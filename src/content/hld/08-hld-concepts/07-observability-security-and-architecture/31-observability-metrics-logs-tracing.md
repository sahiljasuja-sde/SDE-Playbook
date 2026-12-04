---
title: "Monitoring, Logging & Distributed Tracing"
order: 1131
subsection: "HLD Concepts - Observability, Security, and Architecture"
tags: [hld, system-design, topic-31]
---

# Monitoring, Logging & Distributed Tracing — Complete SDE2 Interview Guide

In distributed microservices, a single user request can hop across 10+ services, caches, message queues, and databases. When p99 latency spikes or orders fail intermittently, **Observability**—built on **Metrics**, **Structured Logs**, and **Distributed Tracing**—lets you pinpoint the exact bottleneck or failing hop rapidly.

You should be able to explain:
- The **Three Pillars of Observability** (Metrics, Logs, Distributed Traces) and when each is most effective
- **RED** (Rate, Errors, Duration) and **USE** (Utilization, Saturation, Errors) methodologies, plus why **p99 / p99.9** beat arithmetic averages for latency
- **Structured JSON logging**, high-cardinality pitfalls, and PII/secret redaction
- **Distributed Tracing** (`traceparent` / W3C Trace Context, `trace_id`, `span_id`, tail vs. head sampling)
- Follow-up questions an interviewer might ask

---

## 1. Metrics, Logs & Distributed Tracing Compared

```text
User Request (traceId = abc-123)
  |
  +---> [API Gateway]     spanId=s1 (2ms)
  |        |
  |        +---> [Order Svc]  spanId=s2 (45ms)  <-- Log: orderId=O9 step=RESERVE_INV
  |                 |
  |                 +---> [Inventory DB] spanId=s3 (40ms! Slow lock)
  |
  +---> [Metrics (Prometheus/Grafana)]: order_latency_ms_bucket{le="50"}
```

| Pillar | What It Captures | Storage & Cost Model | Best For |
| :--- | :--- | :--- | :--- |
| **Metrics** | Aggregated numerical time-series (`counter`, `gauge`, `histogram`) | Compact fixed-size time-series; low per-event cost | Real-time alerting, SLIs/SLOs, dashboards, auto-scaling triggers |
| **Logs** | Discrete timestamped event records (structured JSON) | High volume; indexed/archived in object/log stores | Deep forensic debugging of a specific error or request |
| **Distributed Traces** | End-to-end causal DAG of spans across service/RPC boundaries | Sampled spans (1%–10% head or smart tail sampling) | Pinpointing which microservice or DB call caused tail latency |

---

## 2. Tail Latency (`p99`) vs. Mean & RED / USE Methods

Why is **average latency** misleading? If 99 requests take **10 ms** and 1 request takes **3,000 ms**, the average is **39.7 ms**—hiding the fact that 1 in 100 users waited 3 seconds! Always track **percentiles (`p50`, `p95`, `p99`, `p99.9`)** using **histograms** (so percentiles can be aggregated across instances without averaging raw percentiles!).

- **RED Method (for request-driven services/APIs):** **R**ate (req/sec), **E**rrors (failed req/sec), **D**uration (latency distribution).
- **USE Method (for infrastructure/hardware resources like CPU, RAM, disk, NIC, thread pools):** **U**tilization (% busy), **S**aturation (queued/waiting work), **E**rrors (error count).

---

## 3. SDE2 Interview Follow-Up Questions & Answers

**Q1. Why is averaging percentiles across multiple server instances mathematically wrong, and how do Prometheus/OpenTelemetry histograms solve it?**
You cannot average `p99` from Instance A (12 ms) and `p99` from Instance B (80 ms) to get cluster `p99` because percentiles are non-linear order statistics. **Histograms** count observations into fixed upper-bound buckets (`le="10"`, `le="50"`, `le="200"`, `le="+Inf"`). Buckets *are* additive across all instances (`sum by (le) (rate(http_duration_bucket[5m]))`), allowing accurate cluster-wide quantile estimation.

**Q2. What is "High Cardinality" in metrics/logs, and why can an unbounded label like `user_id` or `request_id` crash a time-series database?**
Cardinality is the number of unique label combinations. Adding `user_id` (10 million users) $\times$ `endpoint` (100 routes) $\times$ `status` (5 codes) creates **5 billion active time-series**, exploding TSDB memory and index size and causing OOM crashes. Keep metric labels low-to-medium cardinality (route template `/orders/{id}`, status class `2xx/4xx/5xx`, region) and put `userId` / `requestId` in **logs and trace attributes** instead.

**Q3. What is the difference between Head-Based Sampling and Tail-Based Sampling in Distributed Tracing?**
- **Head-Based Sampling:** Decides at request start (e.g., `sample = (rand() < 0.05)`) whether to record the trace. Cheap and simple, *but* might drop a trace that later errored or hit `p99.9` latency!
- **Tail-Based Sampling:** Buffers/evaluates spans *after* the trace completes so you keep **100% of error and high-latency traces** while sampling only a small fraction of healthy fast traces—requiring a collector tier that aggregates spans of a `trace_id` before deciding.

**Q4. How do you correlate logs and distributed traces during incident investigation?**
Inject `trace_id` and `span_id` into the structured logger context (via thread-local / request context) on every log line so jumping from a slow span in Jaeger/Tempo/Datadog to matching structured logs takes one click.

---

## 5. Quick Revision Sheet

| Concept | One-Line Summary |
| :--- | :--- |
| **Metrics vs. Logs vs. Traces** | Aggregated time-series vs. discrete event records vs. cross-service span DAGs |
| **Histogram Buckets** | Additive across instances; enables accurate cluster-wide `p95`/`p99` calculation |
| **High Cardinality Trap** | Unbounded labels (`requestId`, `userId`) in metrics explode TSDB series memory |
| **Tail Sampling** | Decides after trace completion to retain 100% of errors & slow outliers |

<!-- HLD_SUPPLEMENTAL_GUIDES_START -->

## Supplemental Deep Dives

## Supplemental Guide 44 — Distributed Tracing (Trace IDs, Spans, Context Propagation & Sampling)

* **Category:** Distributed System and Microservices
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** W3C `traceparent`, Spans & Parent-Child Hierarchy, Tail/Head Sampling, Logs & Metrics Correlation

---

### [Topic 44] 1. Detailed Explanation

In a distributed architecture where a single user request fans out across an API gateway, several microservices, a cache, a queue, and multiple databases, **distributed tracing** reconstructs the **end-to-end execution path and latency breakdown** of that single request across process and network boundaries.

#### Core Concepts
1. **Trace & Span:**
   * A **Trace** represents one end-to-end request journey, identified by a globally unique `trace_id`.
   * A **Span** represents a single unit of work within the trace (e.g., an HTTP handler, RPC call, DB query, or queue publish), carrying `span_id`, `parent_span_id`, `start_time`, `duration`, `status`, and structured attributes/tags.
2. **Context Propagation:** Trace context (`trace_id`, `parent_span_id`, sampling flags—e.g., W3C `traceparent` header) is injected into outbound HTTP headers, gRPC metadata, or message queue payloads and extracted by downstream services so spans link into a single tree/DAG.
3. **Sampling (Controlling Cost & Overhead at Scale):** Tracing `100%` of billions of requests is expensive in network, storage, and CPU:
   * **Head-Based Sampling:** Decision (`keep` or `drop`) is made at the **start** of the trace (e.g., `1%` random sample); simple and cheap, but can miss rare `500` errors or high-latency outliers if not sampled.
   * **Tail-Based Sampling:** Collector buffers/evaluates complete traces at the **end** and keeps **100% of error (`5xx`) or slow (`p99+`) traces** plus a small baseline of normal traces—higher collector memory/coordination cost, much better debugging signal.

---

### [Topic 44] 2. Example with Walkthrough

#### Scenario: Diagnosing a `1,800 ms` Checkout Request Across `4` Services
1. API Gateway assigns `trace_id = t_9901`, creates root span `S1` (`GET /checkout`), and forwards `traceparent: 00-t_9901-S1-01` to `Order Service`.
2. `Order Service` records child span `S2` (`createOrder`, `15 ms`), then calls `Payment Service` (`S3`, `1,750 ms`).
3. `Payment Service` records `S4` (`gatewayCharge`, `1,740 ms`).
4. Viewing the waterfall trace immediately pinpoints `S4` (`gatewayCharge`)—not the DB or `Order Service`—as responsible for `96%` of the request's latency.

---

### [Topic 44] Interview Patterns & When to Apply
* **Observability Across Async & Sync Flows:** Whenever designing microservices or event-driven pipelines, mention **propagating `trace_id` / correlation IDs across HTTP/RPC calls *and* message broker headers** so asynchronous consumer work can still be correlated with the originating request.

---

### [Topic 44] Tradeoffs
| Observability Signal | Primary Question It Answers | Cost / Limitation |
| :--- | :--- | :--- |
| **Metrics** (counters, gauges, histograms) | *"Is error rate or `p99` latency rising right now, and how much?"* | Aggregated—loses individual request detail & high-cardinality combinations |
| **Logs** | *"What detailed error message/payload happened at this line/event?"* | High volume/cost if verbose; harder to stitch across services without trace IDs |
| **Distributed Traces** | *"Where did this specific request spend its time across services?"* | Sampling required at high QPS; instrumentation/collector overhead |

---

### [Topic 44] Interview Follow-Ups & Q&A
1. **Q: How do you trace across an *asynchronous message queue* where a producer enqueues a message and a consumer processes it minutes later?**
   * **A:** Inject the `trace_id` and producer `span_id` into the **message headers/metadata** when publishing to the queue/topic, and when the consumer dequeues the message, start a new consumer span linked as a child/follow-on of that producer span (`span link` / `parent_span_id`).
2. **Q: Why does *high-cardinality* tag explosion (like putting unbounded `request_id` or `user_id` into metric labels) cause problems in metrics systems?**
   * **A:** Time-series metrics backends create separate time series per unique label tuple—millions of unique IDs can blow up memory and query latency, whereas `trace_id` / `user_id` belong in **traces/logs** (or indexed lookup stores).

<!-- HLD_SUPPLEMENTAL_GUIDES_END -->

<!-- HLD_CODE_TAB -->

# C++ Histogram Percentile Estimator, Structured Logger & Trace Span Collector — SDE2 LLD Implementation

We'll implement a thread-safe **Observability Toolkit** in C++17 demonstrating:
1. **Cumulative Bucket Histogram** with **linear bucket quantile estimation (`p50`, `p95`, `p99`)** and RED counters (`totalRequests`, `errorCount`)
2. **Thread-Safe Structured JSON Log Emitter** carrying active `traceId` and `spanId` correlation fields with sensitive-key redaction
3. **Distributed Trace Span Recorder** tracking parent-child span durations and filtering slow/error spans for tail-sampling inspection

---

## 1. Design

```text
ObservabilityEngine (mutex)
 ├── LatencyHistogram: bucket upper bounds + cumulative counts -> estimateQuantile(q)
 ├── TraceStore: spanId -> SpanRecord {traceId, parentSpanId, operation, durationMs, isError}
 └── emitStructuredLog(level, traceId, spanId, msg, fields) -> JSON line with redaction
```

---

## 2. Complete C++17 Code (`observability_engine.cpp`)

```cpp
#include <algorithm>
#include <iostream>
#include <mutex>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

using namespace std;

// ============================================================
// 1. Bucketed Histogram with Quantile Estimation
// ============================================================

class LatencyHistogram {
private:
    vector<double> upperBounds; // Sorted ascending (e.g., 10, 25, 50, 100, 250, 500)
    vector<uint64_t> bucketCounts; // bucketCounts[i] = count with value <= upperBounds[i]
    uint64_t infCount = 0;
    uint64_t totalCount = 0;

public:
    explicit LatencyHistogram(vector<double> bounds)
        : upperBounds(move(bounds)), bucketCounts(upperBounds.size(), 0) {
        sort(upperBounds.begin(), upperBounds.end());
    }

    void observe(double latencyMs) {
        ++totalCount;
        bool placed = false;
        for (size_t i = 0; i < upperBounds.size(); ++i) {
            if (latencyMs <= upperBounds[i]) {
                ++bucketCounts[i];
                placed = true;
                break;
            }
        }
        if (!placed) {
            ++infCount;
        }
    }

    // Estimates quantile q in (0.0, 1.0] via linear interpolation within matching bucket
    double quantile(double q) const {
        if (totalCount == 0 || upperBounds.empty()) return 0.0;
        double targetRank = q * static_cast<double>(totalCount);

        uint64_t prevCum = 0;
        double prevBound = 0.0;
        for (size_t i = 0; i < upperBounds.size(); ++i) {
            uint64_t cum = prevCum + bucketCounts[i];
            if (static_cast<double>(cum) >= targetRank) {
                double inBucket = static_cast<double>(bucketCounts[i]);
                double fraction = (inBucket > 0.0)
                                      ? ((targetRank - static_cast<double>(prevCum)) / inBucket)
                                      : 0.0;
                return prevBound + fraction * (upperBounds[i] - prevBound);
            }
            prevCum = cum;
            prevBound = upperBounds[i];
        }
        return upperBounds.back();
    }

    uint64_t count() const { return totalCount; }
};

// ============================================================
// 2. Distributed Trace Span & Structured JSON Logger
// ============================================================

struct SpanRecord {
    string traceId;
    string spanId;
    string parentSpanId;
    string service;
    string operation;
    double durationMs;
    bool error;
};

class ObservabilityCollector {
private:
    mutable mutex mtx;
    LatencyHistogram hist;
    uint64_t errorRequests = 0;
    vector<SpanRecord> spans;
    unordered_set<string> sensitiveKeys{"password", "token", "secret", "card_number"};

    static string escapeJson(const string& s) {
        string out;
        out.reserve(s.size());
        for (char c : s) {
            if (c == '"') out += "\\\"";
            else if (c == '\\') out += "\\\\";
            else out.push_back(c);
        }
        return out;
    }

public:
    explicit ObservabilityCollector(vector<double> latencyBuckets)
        : hist(move(latencyBuckets)) {}

    void recordSpan(const SpanRecord& sp) {
        lock_guard<mutex> lk(mtx);
        hist.observe(sp.durationMs);
        if (sp.error) ++errorRequests;
        spans.push_back(sp);
    }

    void logEvent(const string& level, const string& traceId, const string& spanId,
                  const string& msg, const vector<pair<string, string>>& kvFields) const {
        lock_guard<mutex> lk(mtx);
        string line = "{\"level\":\"" + escapeJson(level) +
                      "\",\"traceId\":\"" + escapeJson(traceId) +
                      "\",\"spanId\":\"" + escapeJson(spanId) +
                      "\",\"msg\":\"" + escapeJson(msg) + "\"";
        for (const auto& [k, v] : kvFields) {
            string safeVal = sensitiveKeys.count(k) ? "[REDACTED]" : v;
            line += ",\"" + escapeJson(k) + "\":\"" + escapeJson(safeVal) + "\"";
        }
        line += "}";
        cout << "[LOG] " << line << "\n";
    }

    vector<SpanRecord> tailSampleOutliers(double slowThresholdMs) const {
        lock_guard<mutex> lk(mtx);
        vector<SpanRecord> kept;
        for (const auto& sp : spans) {
            if (sp.error || sp.durationMs >= slowThresholdMs) {
                kept.push_back(sp);
            }
        }
        return kept;
    }

    double p50() const { lock_guard<mutex> lk(mtx); return hist.quantile(0.50); }
    double p99() const { lock_guard<mutex> lk(mtx); return hist.quantile(0.99); }
    uint64_t errors() const { lock_guard<mutex> lk(mtx); return errorRequests; }
};

int main() {
    ObservabilityCollector obs({10.0, 25.0, 50.0, 100.0, 250.0, 500.0});

    // Record 99 fast spans (~12ms) and 1 slow outlier span (420ms)
    for (int i = 0; i < 99; ++i) {
        obs.recordSpan(SpanRecord{"tr-100", "sp-" + to_string(i), "root",
                                  "order-svc", "GetOrder", 12.0, false});
    }
    obs.recordSpan(SpanRecord{"tr-100", "sp-slow", "root",
                              "order-svc", "GetOrder", 420.0, false});

    cout << "Total spans: " << obs.p50() << "ms p50 | " << obs.p99() << "ms p99\n";

    obs.logEvent("WARN", "tr-100", "sp-slow", "Slow DB query detected",
                 {{"orderId", "ORD-881"}, {"token", "super-secret-jwt"}});

    auto outliers = obs.tailSampleOutliers(/*slowThresholdMs=*/200.0);
    cout << "Tail-sampled slow/error spans retained: " << outliers.size() << "\n";
    return 0;
}
```

---

## 3. Compile and Run

```bash
g++ -std=c++17 -pthread observability_engine.cpp -o observability_engine
./observability_engine
```

---

## 4. Key C++ & SDE2 Walkthrough

- **Bucketed Quantile Approximation (`LatencyHistogram::quantile`):** Mirrors Prometheus histogram quantile calculation using cumulative bucket counts so metrics remain compact and additive across nodes.
- **Automatic PII/Secret Redaction in Structured Logs:** Redacts sensitive fields (`token`, `password`, `secret`, `card_number`) before emitting log lines so credentials never leak into centralized log storage.
