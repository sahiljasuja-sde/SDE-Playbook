---
title: "Q31: Design a Real-Time Analytics Platform"
order: 1331
subsection: "HLD Examples - Data, Search, and Analytics"
tags: [hld, system-design, example, q31]
---

# Q31: Design a Real-Time Analytics Platform — Comprehensive SDE2 HLD Interview Guide

## 1. Problem Overview & Interview Positioning
A real-time event analytics platform ingests high-velocity event streams (e.g., `500,000` events/sec—ad clicks, user interactions, telemetry) and serves low-latency (`< 1s` freshness) aggregations, time-windowed metrics (tumbling, sliding, session windows), and distinct/top-k counts for live dashboards and alerting.

In Tier-1 interviews (Uber, Meta, Databricks), Q31 tests **event-time vs. processing-time & watermarks for late-arriving data**, **windowing semantics (tumbling, sliding, session) & stateful stream processing**, **exact vs. probabilistic/sketch data structures (HyperLogLog for cardinality, Count-Min Sketch / Top-K)**, and **streaming-to-OLAP serving architecture**.

---

## 2. Clarifying Questions to Ask First
Before designing stream windows and aggregation stores, clarify analytics requirements:
1. **Freshness & Window Types:** What is target end-to-end event-to-dashboard freshness (`< 1s`), and which windows are needed (`tumbling`, `sliding`, `session`)?
2. **Late-Arriving Events:** How late can events arrive due to mobile/network delays (e.g., `seconds` to `minutes`), and how should watermarks and allowed lateness handle them?
3. **Exact vs. Approximate Metrics:** Do dashboard queries need exact counts (`COUNT DISTINCT`) or approximate sketches (`HyperLogLog` with `< 1–2%` error at much lower memory)?
4. **Scale & Query Patterns:** What is peak events/sec (`500k+` events/sec) and dashboard query QPS/concurrency?

---

## 3. Capacity Estimation & Back-of-the-Envelope Math
Given `500,000` events/sec (`~43.2B` events/day):
- **Ingest Bandwidth:** At `~300 bytes` average JSON/Avro/Protobuf event payload, `500,000` events/sec $\approx 150\text{ MB/sec}$ (`~12.96 TB/day` raw event stream)—requiring partitioned message queues (e.g., Kafka) and parallel stream workers.
- **Exact vs. HyperLogLog Distinct Count Memory:** Tracking exact unique `user_id`s across `1B` events in a set would require tens of gigabytes of RAM per window/key; a **HyperLogLog (HLL)** register array (e.g., `16 KB` per counter) estimates cardinality across massive streams with roughly `~0.81%` standard error using tiny constant memory.

---

## 4. API Design & Data Model

### Event Ingestion & Dashboard Query APIs
- **Ingest Events (Batch):** `POST /v1/events/batch` (`{"events": [{"event_id": "ev_1", "event_type": "click", "user_id": "u_9", "event_ts_ms": 1733150000000, "props": {...}}]}`) $\rightarrow$ `202 Accepted`.
- **Query Windowed Metric:** `GET /v1/analytics/metrics?metric=ad_clicks&window=sliding_1h&slide_sec=60&end_ts_ms=...`.

### Core Data & Stream Models
- **Event Envelope:** `event_id` (for deduplication), `event_type`, `partition_key`, `event_ts_ms` (event time), `ingest_ts_ms` (processing/ingest time), `payload`.
- **Windowed Aggregate State:** `(metric_key, window_start_ms, window_end_ms)` $\rightarrow$ `count`, `sum`, `hll_sketch` / `approx_distinct`.

---

## 5. High-Level Architecture & Real-World Engineering Examples

```text
[Event Producers] --(Batch / SDK)--> [Ingestion Tier] -> [Partitioned Event Log (Kafka)]
                                                                 |
                                                                 v
                                                   [Stream Processor (Flink / Workers)]
                                                    - Event-time assignment & Watermarks
                                                    - Tumbling / Sliding / Session windows
                                                    - Exact / HyperLogLog sketches
                                                                 |
                                        +------------------------+------------------------+
                                        v                                                 v
                         [Real-Time Serving / OLAP Store]                   [Alerting / Live Push]
                          (Pre-aggregated windows / Druid / ClickHouse)         (Thresholds & dashboards)
```

### Real-World Examples & Industry Patterns
- **Watermarks for Late-Arriving Data:** Because network delays mean an event with `event_ts = 10:01` might arrive at `10:06`, stream processors track a **watermark** (`max_observed_event_ts - allowed_lateness`) to advance event-time progress—delaying final window closure until the watermark passes the window end so late events within the window still update aggregates cleanly.
- **Pre-Aggregated Windows + Fast OLAP Store:** Pre-computing rolling/windowed metrics in stream workers and storing compact window rollups in a fast serving/OLAP store keeps dashboard queries sub-second without scanning billions of raw events on every chart load.

---

## 6. How to Answer Theoretically in an Interview (Model Script)
1. **Buffer & Partition Event Ingestion:** *"I'll ingest events into a partitioned log/stream (Kafka) keyed for parallel processing so `500k+` events/sec scales horizontally."*
2. **Use Event Time + Watermarks for Late Data:** *"I'll compute windows on `event_ts` rather than arrival time and use watermarks + allowed lateness so delayed events still land in their true time window."*
3. **Combine Sketches & Fast Serving Rollups:** *"For high-cardinality distinct counts I'll use HyperLogLog sketches, and store pre-aggregated window metrics in a low-latency serving/OLAP store for `< 1s` dashboard freshness."*

---

## 7. Deep-Dive Follow-Up Topics & Detailed Explanations

### Follow-Up 1: How do you compute a 1-hour sliding window count when events arrive 5 minutes late due to network delays?
Drive windowing off **event timestamps (`event_ts`)** and advance a **watermark** (`watermark = max_seen_event_ts - lateness_tolerance`, e.g., `5 minutes` lag). Windows remain open/updatable until the watermark passes `window_end_ts` (or trigger early/continuous panes for live dashboard freshness and finalize/update on late events within the allowed lateness grace period).

### Follow-Up 2: How do you count distinct unique users across 1B+ events in real time without huge RAM?
Use **HyperLogLog (HLL)**: hashes each item (`user_id`), looks at the position of the first `1`-bit in the hash prefix to update buckets/registers, and estimates cardinality from the harmonic mean across registers—using a few kilobytes per counter instead of storing millions/billions of raw IDs.

### Follow-Up 3: How do you handle duplicate events from producer retries during network blips?
Deduplicate within a bounded window using `event_id` (e.g., an in-memory/Redis/stateful deduplication window keyed by `event_id` with TTL matching the retry/lateness window) before updating window counters.

<!-- HLD_CODE_TAB -->

# Q31: C++17 LLD Implementation & Interview Follow-Ups — Real-Time Analytics Platform

## 1. LLD Design Overview
This C++17 implementation models a core **Event-Time Stream Aggregator with Watermark Late-Event Handling, Event-ID Deduplication & HyperLogLog-Style Cardinality Sketch** with:
- **Event Deduplication & Watermark Tracking** (`ingestEvent` with `eventId` dedup, `maxSeenEventTsMs`, and `watermarkMs = maxSeenEventTsMs - allowedLatenessMs`).
- **Tumbling Window Aggregation (`windowSizeMs`)** tracking exact `count` and a compact **HyperLogLog (`m = 64` registers)** unique-user estimator per window.

---

## 2. Complete C++17 Code (`real_time_analytics_lld.cpp`)

```cpp
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <iostream>
#include <mutex>
#include <optional>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

using namespace std;

static uint64_t hash64(const string& s) {
    uint64_t h = 14695981039346656037ULL;
    for (unsigned char c : s) {
        h ^= static_cast<uint64_t>(c);
        h *= 1099511628211ULL;
    }
    return h;
}

// Compact HyperLogLog estimator with 64 registers (b = 6 bits for bucket index)
class HyperLogLog64 {
private:
    static constexpr int B = 6;
    static constexpr size_t M = 1ULL << B; // 64 registers
    vector<uint8_t> reg;

    static uint8_t rhoLeadingZeros(uint64_t w, int maxBits) {
        uint8_t rank = 1;
        for (int bit = maxBits - 1; bit >= 0; --bit) {
            if ((w >> bit) & 1ULL) break;
            ++rank;
        }
        return rank;
    }

public:
    HyperLogLog64() : reg(M, 0) {}

    void add(const string& item) {
        uint64_t h = hash64(item);
        size_t idx = static_cast<size_t>(h >> (64 - B));
        uint64_t rem = h << B;
        uint8_t rank = rhoLeadingZeros(rem, 64 - B);
        if (rank > reg[idx]) {
            reg[idx] = rank;
        }
    }

    double estimate() const {
        double alpha = 0.709; // Bias correction for m >= 64
        double sumInv = 0.0;
        size_t zeros = 0;
        for (uint8_t v : reg) {
            sumInv += ldexp(1.0, -static_cast<int>(v));
            if (v == 0) ++zeros;
        }
        double est = alpha * static_cast<double>(M) * static_cast<double>(M) / sumInv;
        if (est <= 2.5 * static_cast<double>(M) && zeros > 0) {
            est = static_cast<double>(M) * log(static_cast<double>(M) / static_cast<double>(zeros));
        }
        return est;
    }
};

struct WindowAggregate {
    long long windowStartMs;
    long long windowEndMs;
    uint64_t eventCount = 0;
    HyperLogLog64 distinctUsersHll;
    bool finalized = false;
};

struct AnalyticsEvent {
    string eventId;
    string metricKey;
    string userId;
    long long eventTsMs;
};

class RealTimeAnalyticsEngine {
private:
    mutable mutex mtx;
    long long windowSizeMs;
    long long allowedLatenessMs;
    long long maxSeenEventTsMs = 0;
    long long watermarkMs = 0;

    unordered_set<string> seenEventIds;
    // metricKey -> (windowStartMs -> WindowAggregate)
    unordered_map<string, unordered_map<long long, WindowAggregate>> windowsByMetric;

public:
    RealTimeAnalyticsEngine(long long winSizeMs = 60000, long long latenessMs = 5000)
        : windowSizeMs(max<long long>(1000, winSizeMs)),
          allowedLatenessMs(max<long long>(0, latenessMs)) {}

    // Returns true if ingested, false if duplicate or too late past watermark
    bool ingest(const AnalyticsEvent& ev) {
        lock_guard<mutex> lk(mtx);
        if (!seenEventIds.insert(ev.eventId).second) {
            return false; // Duplicate event_id ignored
        }

        if (ev.eventTsMs > maxSeenEventTsMs) {
            maxSeenEventTsMs = ev.eventTsMs;
            watermarkMs = maxSeenEventTsMs - allowedLatenessMs;
        }

        long long winStart = (ev.eventTsMs / windowSizeMs) * windowSizeMs;
        long long winEnd = winStart + windowSizeMs;

        // Drop if window already finalized past watermark
        if (watermarkMs >= winEnd) {
            return false;
        }

        auto& agg = windowsByMetric[ev.metricKey][winStart];
        agg.windowStartMs = winStart;
        agg.windowEndMs = winEnd;
        agg.eventCount += 1;
        agg.distinctUsersHll.add(ev.userId);
        return true;
    }

    void advanceWatermarkSweep() {
        lock_guard<mutex> lk(mtx);
        for (auto& [_, winMap] : windowsByMetric) {
            for (auto& [_, agg] : winMap) {
                if (watermarkMs >= agg.windowEndMs) {
                    agg.finalized = true;
                }
            }
        }
    }

    optional<pair<uint64_t, double>> getWindowStats(const string& metricKey, long long winStartMs) const {
        lock_guard<mutex> lk(mtx);
        auto mIt = windowsByMetric.find(metricKey);
        if (mIt == windowsByMetric.end()) return nullopt;
        auto wIt = mIt->second.find(winStartMs);
        if (wIt == mIt->second.end()) return nullopt;
        const auto& agg = wIt->second;
        return make_pair(agg.eventCount, agg.distinctUsersHll.estimate());
    }

    long long currentWatermarkMs() const {
        lock_guard<mutex> lk(mtx);
        return watermarkMs;
    }
};

int main() {
    // 60s tumbling windows, 5s allowed lateness
    RealTimeAnalyticsEngine engine(/*winSizeMs=*/60000, /*latenessMs=*/5000);

    // Events in window [60000, 120000)
    engine.ingest(AnalyticsEvent{"e1", "ad_click", "u1", 65000});
    engine.ingest(AnalyticsEvent{"e1", "ad_click", "u1", 65000}); // Duplicate -> ignored
    engine.ingest(AnalyticsEvent{"e2", "ad_click", "u1", 66000}); // Same user u1
    engine.ingest(AnalyticsEvent{"e3", "ad_click", "u2", 67000});

    // Advance max seen timestamp to 122000 -> watermark = 117000 (< 120000 window end, so still open)
    engine.ingest(AnalyticsEvent{"e4", "ad_click", "u3", 122000});
    // Late event for [60000, 120000) arrives at eventTs=68000 while watermark=117000 (< 120000) -> accepted!
    bool lateOk = engine.ingest(AnalyticsEvent{"e5", "ad_click", "u4", 68000});

    auto stats = engine.getWindowStats("ad_click", 60000);
    cout << "Late event accepted=" << lateOk
         << " | watermark=" << engine.currentWatermarkMs()
         << " | win[60k..120k] count=" << stats->first
         << " | approxDistinctUsers=" << stats->second << "\n";
    return 0;
}
```

---

## 3. Compile & Run
```bash
g++ -std=c++17 -pthread real_time_analytics_lld.cpp -o real_time_analytics_lld
./real_time_analytics_lld
```

---

## 4. Code Walkthrough & Follow-Up Questions

### Code Walkthrough
- **Event-Time Watermark (`watermarkMs = maxSeenEventTsMs - allowedLatenessMs`):** Keeps window `[60000, 120000)` open until `watermarkMs >= 120000`, allowing late events within the lateness tolerance to still contribute.
- **`HyperLogLog64`:** Hashes `userId` into `64` registers and computes a cardinality estimate without storing individual user IDs.

### Implementation-Focused Follow-Ups
1. **Why is `watermarkMs` based on `ev.eventTsMs` (event time) rather than wall-clock/arrival time?**
   - Mobile/edge devices or network queues can delay event delivery; using `eventTsMs` groups each event into the time window when the action actually happened.
2. **In a long-running stream processor, why shouldn't `seenEventIds` grow without bound?**
   - Keeping every `event_id` forever would exhaust memory; prune/expire `event_id`s older than the maximum deduplication/lateness window (e.g., via a time-bucketed set or TTL).
3. **Why does `HyperLogLog64` return an approximate distinct count (`~4` for 4 distinct users `u1..u4` in small samples) instead of an exact integer?**
   - HLL trades slight estimation variance (especially at small counts or with 64 registers) for constant, tiny memory across massive unique key spaces.
