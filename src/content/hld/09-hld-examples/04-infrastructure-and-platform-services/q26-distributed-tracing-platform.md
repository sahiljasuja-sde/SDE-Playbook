---
title: "Q26: Design a Distributed Tracing Platform (Jaeger / Zipkin)"
order: 1326
subsection: "HLD Examples - Infrastructure and Platform Services"
tags: [hld, system-design, example, q26]
---

# Q26: Design a Distributed Tracing Platform (Jaeger / Zipkin) — Comprehensive SDE2 HLD Interview Guide

## 1. Problem Overview & Interview Positioning
A distributed tracing platform tracks end-to-end requests as they traverse microservices, queues, and databases by correlating **spans** (timed units of work with `trace_id`, `span_id`, `parent_span_id`, start/duration, tags/logs) into **traces**, supporting **head/tail sampling**, **low-overhead instrumentation**, **high-volume ingestion**, and **latency/dependency queries**.

In Tier-1 interviews, Q26 tests **high-throughput asynchronous span ingestion & sampling strategies (head vs. tail sampling)**, **trace/span data modeling & indexing by `trace_id` vs. service/tag/latency queries**, **context propagation (W3C Trace Context)**, and **cost/cardinality control at scale**.

---

## 2. Clarifying Questions to Ask First
1. **Sampling Strategy:** Should sampling happen at request entry (**head sampling**), after observing errors/high latency across the full trace (**tail sampling**), or both?
2. **Scale & Retention:** What is span/sec ingestion volume, and how long must hot traces be searchable vs. archived to cheap object storage?
3. **Query Patterns:** Are lookups primarily by `trace_id` / error / latency percentile (`p99`), or heavy arbitrary tag/attribute searches?
4. **Overhead & Context:** Which propagation format (`traceparent` / W3C Trace Context) is used, and what is the max client/agent CPU/memory overhead budget?

---

## 3. Capacity Estimation & Back-of-the-Envelope Math
Suppose a microservice fleet generates `500,000` spans/sec (`~43.2B` spans/day) across `2,000` services:
- **Raw Span Ingestion:** At `~1 KB` average JSON/protobuf span payload (with tags/events), `500,000` spans/sec $\approx 500\text{ MB/sec}$ (`~43.2 TB/day` raw before sampling/compression).
- **Head Sampling Impact:** If head sampling keeps `1%` (`0.01`) of normal traffic plus `100%` of error/debug traces (say `~2%` effective retention), ingested/indexed volume drops by `~50x`—dramatically cutting storage, indexing CPU, and network egress.
- **Tail Sampling Buffer Math:** Buffering traces in memory for `10–30s` until all spans arrive requires routing all spans of a given `trace_id` to the **same tail-sampling collector** (e.g., consistent hashing on `trace_id`) and sizing RAM for in-flight traces.

---

## 4. API Design & Data Model

### Span Ingestion & Query APIs
- **Ingest Spans (gRPC / HTTP Batch):** `POST /v1/traces` (`{"resourceSpans": [{"trace_id": "4bf92f...", "span_id": "00f067...", "parent_span_id": "...", "name": "POST /checkout", "start_ns": ..., "duration_ns": ..., "status": "ERROR", "attributes": {...}}]}`) $\rightarrow$ `202 Accepted`.
- **Get Trace by ID:** `GET /v1/traces/{trace_id}` $\rightarrow$ returns full span tree/waterfall for `trace_id`.
- **Search Traces:** `GET /v1/traces?service=payment-service&min_duration_ms=500&status=ERROR&limit=20`.

### Core Data Models
- **Span Record:** `trace_id`, `span_id`, `parent_span_id`, `service_name`, `operation_name`, `start_time_us`, `duration_us`, `status_code`, `tags` (key-value), `logs/events`.
- **Trace Lookup / Storage:** Keyed primarily by `trace_id` (so reconstructing a full trace is a single key/partition lookup) plus secondary/time-bucketed indexes on `(service_name, start_time, duration/error)` or columnar/object storage for historical traces.

---

## 5. High-Level Architecture & Real-World Engineering Examples

```text
[Microservices + Tracing SDK] --(W3C traceparent header + async batch)--> [Collector / Ingestion Tier]
                                                                                 |
                         +-------------------------------------------------------+
                         | (Optional Tail Sampling: route same trace_id to same sampler node)
                         v
              [Kafka / Ingestion Buffer] -> [Indexer & Storage Writers]
                                                |-- Fast lookup by trace_id (KV / Wide-Column)
                                                +-- Time-partitioned / Object Store (Cold/Archive)
```

### Real-World Examples & Industry Patterns
- **OpenTelemetry & W3C `traceparent`:** Standardizes `trace_id`, `parent_id`, and `trace_flags` across HTTP/gRPC/Kafka headers so spans from polyglot services link into one trace.
- **Head vs. Tail Sampling:** Head sampling is simple and stateless at the edge, but misses rare errors or `p99.9` latency spikes if that request wasn't sampled at `t = 0`; **tail sampling** decides *after* collecting spans of a trace whether it had an error or high latency, at the cost of stateful buffering and `trace_id`-consistent routing.

---

## 6. How to Answer Theoretically in an Interview (Model Script)
1. **Keep Instrumentation Non-Blocking & Bounded:** *"Apps buffer spans in memory and flush asynchronously in batches to collectors so tracing never adds blocking latency to business requests."*
2. **Choose Sampling Deliberately:** *"I'll combine head sampling for baseline traffic with trace-ID-routed tail sampling to retain 100% of errors and slow/outlier traces without paying to store every healthy span."*
3. **Optimize Storage for Trace Reconstruction:** *"I'll partition/key span storage by `trace_id` for fast waterfall assembly, keep hot indexed windows short, and tier older traces to compressed object storage."*

---

## 7. Deep-Dive Follow-Up Topics & Detailed Explanations

### Follow-Up 1: Compare Head Sampling vs. Tail Sampling—what are the operational trade-offs?
- **Head Sampling:** Decision is made at the first service (`sampled = true/false`) and propagated downstream. Very cheap and stateless, but you lose visibility into rare failures or tail-latency outliers that happened not to be picked initially.
- **Tail Sampling:** Waits until a trace completes (or times out) before keeping/dropping it, guaranteeing capture of errors and slow traces. However, it requires **consistent routing by `trace_id`** to the same sampler instance, stateful memory buffers for in-flight spans, and careful handling of late/straggler spans.

### Follow-Up 2: How do you prevent high-cardinality span tags/attributes from blowing up index costs?
Allowlist high-value indexed attributes (`service`, `operation`, `status`, `http.status_code`), store high-cardinality attributes (like `request_id` or `user_id`) inside the raw span payload rather than indexing every unique value in an inverted index, and enforce per-span tag count/size limits at ingestion.

### Follow-Up 3: How do you reconstruct a trace tree when spans arrive out of order or from multiple clock sources?
Group spans by `trace_id`, link via `parent_span_id` (handling missing/orphan parents gracefully), and use monotonic/relative durations or clock-skew-aware ordering when rendering parent-child timing waterfalls.

<!-- HLD_CODE_TAB -->

# Q26: C++17 LLD Implementation & Interview Follow-Ups — Distributed Tracing Platform

## 1. LLD Design Overview
This C++17 implementation models a core **Distributed Tracing Collector with Head + Tail Sampling, Trace-ID Grouping & Latency/Error Querying** with:
- **Head Sampler (`headSampleRate`)** plus **Tail Sampling Policy** retaining any trace with an `ERROR` span or `durationUs >= slowThresholdUs` after a trace window closes.
- **Trace Assembly & Search** (`getTrace`, `queryTraces`) reconstructing spans by `traceId` and filtering by service, error status, or minimum duration.

---

## 2. Complete C++17 Code (`distributed_tracing_lld.cpp`)

```cpp
#include <algorithm>
#include <cstdint>
#include <iostream>
#include <mutex>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

using namespace std;

enum class SpanStatus { OK, ERROR };

struct Span {
    string traceId;
    string spanId;
    string parentSpanId;
    string serviceName;
    string operationName;
    long long startTimeUs;
    long long durationUs;
    SpanStatus status = SpanStatus::OK;
    bool headSampled = false;
};

class DistributedTracerEngine {
private:
    mutable mutex mtx;
    double headSampleRate;      // e.g. 0.10 = 10% baseline head sample
    long long slowThresholdUs;  // e.g. 500000 us = 500ms tail-sample trigger

    // traceId -> collected spans
    unordered_map<string, vector<Span>> bufferByTrace;
    // traceId -> finalized/retained spans after sampling evaluation
    unordered_map<string, vector<Span>> retainedTraces;
    unordered_set<string> droppedTraces;

    static bool deterministicHeadSample(const string& traceId, double rate) {
        if (rate >= 1.0) return true;
        if (rate <= 0.0) return false;
        uint64_t h = 14695981039346656037ULL;
        for (unsigned char c : traceId) {
            h ^= static_cast<uint64_t>(c);
            h *= 1099511628211ULL;
        }
        double norm = static_cast<double>(h % 10000ULL) / 10000.0;
        return norm < rate;
    }

    bool shouldKeepTraceTailLocked(const vector<Span>& spans) const {
        for (const auto& s : spans) {
            if (s.headSampled) return true;
            if (s.status == SpanStatus::ERROR) return true;
            if (s.durationUs >= slowThresholdUs) return true;
        }
        return false;
    }

public:
    DistributedTracerEngine(double headRate = 0.0, long long slowUs = 500000)
        : headSampleRate(headRate), slowThresholdUs(slowUs) {}

    void ingestSpan(Span sp) {
        lock_guard<mutex> lk(mtx);
        if (droppedTraces.count(sp.traceId)) return;

        // If already retained by tail/head policy, append directly
        if (retainedTraces.count(sp.traceId)) {
            retainedTraces[sp.traceId].push_back(move(sp));
            return;
        }

        sp.headSampled = deterministicHeadSample(sp.traceId, headSampleRate);
        string tid = sp.traceId;
        bufferByTrace[tid].push_back(move(sp));

        // Immediate promotion if an error or slow span arrives
        if (shouldKeepTraceTailLocked(bufferByTrace[tid])) {
            retainedTraces[tid] = move(bufferByTrace[tid]);
            bufferByTrace.erase(tid);
        }
    }

    // Finalizes buffered traces (e.g., on trace completion / window flush)
    void finalizeBufferedTraces() {
        lock_guard<mutex> lk(mtx);
        for (auto& [tid, spans] : bufferByTrace) {
            if (shouldKeepTraceTailLocked(spans)) {
                retainedTraces[tid] = move(spans);
            } else {
                droppedTraces.insert(tid);
            }
        }
        bufferByTrace.clear();
    }

    vector<Span> getTrace(const string& traceId) const {
        lock_guard<mutex> lk(mtx);
        auto it = retainedTraces.find(traceId);
        return (it == retainedTraces.end()) ? vector<Span>{} : it->second;
    }

    vector<string> searchTraceIds(const string& serviceName,
                                  bool onlyErrors,
                                  long long minDurationUs) const {
        lock_guard<mutex> lk(mtx);
        vector<string> matched;
        for (const auto& [tid, spans] : retainedTraces) {
            bool ok = false;
            for (const auto& s : spans) {
                bool svcMatch = serviceName.empty() || (s.serviceName == serviceName);
                bool errMatch = !onlyErrors || (s.status == SpanStatus::ERROR);
                bool durMatch = (s.durationUs >= minDurationUs);
                if (svcMatch && errMatch && durMatch) {
                    ok = true;
                    break;
                }
            }
            if (ok) matched.push_back(tid);
        }
        return matched;
    }

    size_t retainedTraceCount() const {
        lock_guard<mutex> lk(mtx);
        return retainedTraces.size();
    }
};

int main() {
    // 0% baseline head sample, keep traces with ERROR or duration >= 200ms (200,000 us)
    DistributedTracerEngine tracer(/*headRate=*/0.0, /*slowUs=*/200000);

    // Trace 1: fast & healthy -> dropped on finalize
    tracer.ingestSpan(Span{"tr_fast", "s1", "", "api-gw", "GET /items", 1000, 15000, SpanStatus::OK});
    tracer.ingestSpan(Span{"tr_fast", "s2", "s1", "db", "SELECT", 1005, 8000, SpanStatus::OK});

    // Trace 2: slow span (320ms) -> retained by tail policy
    tracer.ingestSpan(Span{"tr_slow", "s3", "", "order-svc", "POST /order", 2000, 320000, SpanStatus::OK});

    // Trace 3: error span -> retained by tail policy
    tracer.ingestSpan(Span{"tr_err", "s4", "", "pay-svc", "POST /charge", 3000, 40000, SpanStatus::ERROR});

    tracer.finalizeBufferedTraces();

    cout << "Retained traces=" << tracer.retainedTraceCount()
         << " (tr_fast dropped, tr_slow & tr_err kept)\n";
    auto slowMatches = tracer.searchTraceIds("order-svc", false, 200000);
    auto errMatches = tracer.searchTraceIds("", true, 0);
    cout << "Slow order-svc traces=" << slowMatches.size()
         << " | Error traces=" << errMatches.size() << "\n";
    return 0;
}
```

---

## 3. Compile & Run
```bash
g++ -std=c++17 -pthread distributed_tracing_lld.cpp -o distributed_tracing_lld
./distributed_tracing_lld
```

---

## 4. Code Walkthrough & Follow-Up Questions

### Code Walkthrough
- **Deterministic Head Sampling (`deterministicHeadSample`):** Hashes `traceId` so all spans of a trace agree on whether head sampling was enabled without needing extra network coordination.
- **Tail Retention & Finalization (`shouldKeepTraceTailLocked` + `finalizeBufferedTraces`):** Retains traces with errors or slow spans (`>= slowThresholdUs`) and drops healthy fast traces once finalized.

### Implementation-Focused Follow-Ups
1. **Why must all spans belonging to the same `traceId` be routed to the same tail-sampling collector node in a distributed cluster?**
   - If span 1 of `trace_abc` lands on Collector A and span 2 lands on Collector B, neither collector sees the complete trace in memory to make an accurate tail-sampling decision.
2. **In `ingestSpan`, why promote a trace immediately to `retainedTraces` when `shouldKeepTraceTailLocked` becomes true?**
   - Once an error or slow span is seen, we already know we want to keep the trace—promoting it avoids keeping it in the temporary buffer and lets subsequent spans append straight into the retained set.
3. **What is the risk of holding traces in `bufferByTrace` too long when traffic spikes?**
   - Unbounded buffering can exhaust memory during traffic surges; in production, enforce a strict buffer memory cap, bounded trace timeout (`TTL`), and drop/fallback safely under memory pressure.
