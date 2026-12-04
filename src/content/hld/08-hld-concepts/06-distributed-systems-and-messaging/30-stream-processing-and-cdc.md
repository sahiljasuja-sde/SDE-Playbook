---
title: "Stream Processing & Change Data Capture (CDC)"
order: 1130
subsection: "HLD Concepts - Distributed Systems and Messaging"
tags: [hld, system-design, topic-30]
---

# Stream Processing & Change Data Capture (CDC) — Complete SDE2 Interview Guide

Modern data architectures rely on **Stream Processing** (Flink, Kafka Streams, Spark Structured Streaming) for low-latency aggregations over unbounded event streams, and **Change Data Capture (CDC)** (Debezium tailing DB WAL/binlogs) to stream database mutations reliably into caches, search indexes, and data lakes.

You should be able to explain:
- **Event Time vs. Processing Time** and why **Watermarks** + **Allowed Lateness** are needed for out-of-order late events
- **Windowing types:** Tumbling, Hopping/Sliding, and Session windows
- How **CDC (Log-Based)** works vs. polling/dual-writes, and how it powers cache invalidation, search sync, and CQRS projections
- Follow-up questions an interviewer might ask

---

## 1. Event Time, Watermarks & Windowing

Events generated on mobile devices or across regions often arrive out of order:

```text
Event Time (when action happened):   t=10:01:02 arrives BEFORE t=10:00:58 (delayed network)
Watermark W(t):                     Asserts "no event with eventTime < W(t) is expected"
Window [10:00:00 .. 10:01:00):
  - Closes when Watermark passes 10:01:00
  - Late event with eventTime=10:00:58 arriving slightly late can still update via Allowed Lateness
```

| Window Type | Behavior | Example Use Case |
| :--- | :--- | :--- |
| **Tumbling Window** | Fixed-size, non-overlapping contiguous buckets (e.g., every 1 minute) | Per-minute RPS / error-rate alerts |
| **Sliding / Hopping Window** | Fixed size $W$ advancing by step $S < W$ (e.g., 5-minute window sliding every 10s) | Rolling 5-minute anomaly detection |
| **Session Window** | Dynamic gap-based window closing after `gapTimeout` of inactivity per key | User browsing/checkout session analytics |

---

## 2. Log-Based Change Data Capture (CDC)

Instead of asking applications to dual-write to SQL + Redis + Elasticsearch (which risks partial failures and drift) or cron-polling `WHERE updated_at > ?` (which misses hard deletes and adds DB load), **Log-Based CDC** tails the database's transaction log (PostgreSQL WAL / MySQL Binlog) and emits ordered `INSERT / UPDATE / DELETE` events to Kafka:

```text
[Primary DB] --(WAL / Binlog stream)--> [CDC Connector (Debezium)] ---> [Kafka Topic]
                                                                          |-- Consumer 1: Evict/Update Redis Cache
                                                                          |-- Consumer 2: Index into Elasticsearch
                                                                          +-- Consumer 3: Sink to Iceberg/S3 Lakehouse
```

---

## 3. SDE2 Interview Follow-Up Questions & Answers

**Q1. Why is Event Time preferred over Processing Time for aggregations like "purchases per minute"?**
Processing time measures when the stream processor *receives* the event—so a mobile user whose phone was offline for 10 minutes and then synced would skew the *current* minute's metrics instead of the minute the purchase actually occurred. Event time groups events by their true occurrence timestamp, using **watermarks** to bound how long window state waits for out-of-order arrivals.

**Q2. How does Log-Based CDC avoid missing `DELETE` operations or stressing the primary DB with polling queries?**
Tailing the WAL/binlog captures every committed row mutation—including `DELETE`s and exact before/after images—directly from the replication stream without running repeated full/index scans against live tables.

**Q3. What happens to stateful stream operators (`countByWindow`, `join`) when a worker node crashes?**
Stateful stream engines take periodic **distributed checkpoints** (e.g., Chandy-Lamport barriers in Apache Flink) of operator state + Kafka offsets into durable object storage (S3). On worker crash, the job restarts from the latest completed checkpoint and replays Kafka from that checkpoint offset.

---

## 4. Quick Revision Sheet

| Concept | One-Line Summary |
| :--- | :--- |
| **Event Time + Watermark** | Groups by true occurrence time; watermark tracks out-of-order progress |
| **Tumbling vs. Session Window** | Fixed non-overlapping buckets vs. activity-gap bounded per-key windows |
| **Log-Based CDC** | Streams DB WAL/binlog mutations reliably into Kafka without dual-writes |
| **Checkpointed State** | Periodically snapshots operator state + offsets to durable storage for recovery |

<!-- HLD_SUPPLEMENTAL_GUIDES_START -->

## Supplemental Deep Dives

## Supplemental Guide 36 — Change Data Capture (CDC) & Transactional Outbox

* **Category:** Asynchronous Communication
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Database WAL / Binlog, Dual-Write Problem, Transactional Outbox Pattern, Cache / Search / Analytics Sync

---

### [Topic 36] 1. Detailed Explanation

**Change Data Capture (CDC)** captures row-level inserts, updates, and deletes (`INSERT`, `UPDATE`, `DELETE`) directly from a database's **Write-Ahead Log (WAL) or binary log (binlog)** and streams them as structured events to downstream systems (message brokers, search indexes, caches, data warehouses, or microservices).

#### Why CDC Beats Naive Dual-Writes
If an application writes to **both** the database and a message broker (`db.save(order); kafka.publish(orderCreated);`), partial failures happen:
* If `db.save` succeeds and `kafka.publish` fails $\to$ **downstream services never learn about the order** (inconsistent state).
* If `kafka.publish` succeeds and `db.save` fails/rolls back $\to$ **downstream services act on an order that doesn't exist**.

**CDC (often paired with the Transactional Outbox pattern)** solves this by reading committed changes straight from the database's single source-of-truth log:
1. App commits business row **and** an `outbox_event` row inside **one local ACID database transaction**.
2. CDC connector (e.g., Debezium) tails the DB log/WAL and publishes committed outbox/table changes reliably to the event stream.

---

### [Topic 36] 2. Example with Walkthrough

#### Scenario: Keeping Product Search Index & Cache Synced with PostgreSQL
1. Merchant updates `products` row `id = 501` (`price = 4999`, `stock = 12`) in PostgreSQL and commits.
2. PostgreSQL appends the change to its **WAL**.
3. CDC pipeline reads the WAL event `{ "op": "u", "id": 501, "price": 4999, "stock": 12 }` and publishes it to `db.catalog.products`.
4. Downstream consumers update **Elasticsearch** (so search price/availability stays fresh) and **invalidate/refresh Redis**—without adding synchronous search/cache calls onto the primary write path.

---

### [Topic 36] Interview Patterns & When to Apply
* **Polyglot Data Sync Without Dual-Writes:** Mention **CDC** whenever a system needs to propagate database state changes to **search indexes, caches, analytics/OLAP stores, or other microservices** reliably without fragile dual-writes or heavy batch ETL polling.

---

### [Topic 36] Tradeoffs
| Approach | Consistency & Reliability | Write Path Latency | Operational Complexity |
| :--- | :--- | :--- | :--- |
| **Naive Dual-Write (DB + Broker)** | Vulnerable to partial failure & split state | Medium (two network calls on write) | Simple initially, but bug-prone under retries/crashes |
| **Transactional Outbox + CDC** | Strong alignment with committed DB state (at-least-once stream) | Low (single local DB transaction on write) | Requires CDC connector, WAL/binlog retention, & idempotent consumers |
| **Periodic Batch Polling (`SELECT WHERE updated_at > ...`)** | Can miss rapid updates/deletes or add DB scan load | N/A (async batch) | Simple to start, but higher lag & DB load at high QPS |

---

### [Topic 36] Interview Follow-Ups & Q&A
1. **Q: Why must downstream consumers of CDC events still be *idempotent*?**
   * **A:** CDC connectors (or broker delivery after a connector restart/crash) typically guarantee **at-least-once** delivery—re-reading a WAL position after a crash can re-emit a change event that was already processed downstream.
2. **Q: What operational risk does WAL/binlog-based CDC introduce on the primary database?**
   * **A:** If the CDC connector goes offline or lags behind a heavy write burst, the database may be forced to retain WAL/binlog segments longer than normal, risking **disk space exhaustion** if retention isn't bounded and monitored.

<!-- HLD_SUPPLEMENTAL_GUIDES_END -->

<!-- HLD_CODE_TAB -->

# C++ Event-Time Tumbling Window Aggregator with Watermarks & CDC Sink — SDE2 LLD Implementation

We'll implement a clean **Event-Time Tumbling Window Stream Aggregator & CDC Event Router** in C++17 demonstrating:
1. **Event-Time Bucketing** (`windowStart = (eventTimeSec / windowSizeSec) * windowSizeSec`) handling out-of-order events
2. **Watermark-Driven Window Closing** (`watermarkSec >= windowEndSec` emits finalized window aggregates and evicts closed window state)
3. **CDC Mutation Router** dispatching `INSERT`, `UPDATE`, and `DELETE` records to downstream cache invalidation and search-index consumers

---

## 1. Design

```text
TumblingWindowAggregator (windowSizeSec)
 ├── windowsByKeyAndStart: (key, windowStartSec) -> WindowAggregate {sum, count}
 ├── ingestEvent(key, value, eventTimeSec)
 └── advanceWatermark(watermarkSec) -> finalizes & evicts windows where windowEnd <= watermarkSec

CdcEventRouter
 └── route(CdcChangeEvent {op: INSERT|UPDATE|DELETE, table, id, payload}) -> updates read/cache sinks
```

---

## 2. Complete C++17 Code (`stream_window_cdc.cpp`)

```cpp
#include <cstdint>
#include <iostream>
#include <map>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

// ============================================================
// 1. Event-Time Tumbling Window Aggregator with Watermarks
// ============================================================

struct WindowAgg {
    long long sum = 0;
    uint64_t count = 0;
};

struct ClosedWindowResult {
    string key;
    long long windowStartSec;
    long long windowEndSec;
    long long sum;
    uint64_t count;
};

class TumblingWindowAggregator {
private:
    long long windowSizeSec;
    // (key) -> (windowStartSec -> WindowAgg)
    unordered_map<string, map<long long, WindowAgg>> state;
    long long currentWatermarkSec = 0;

public:
    explicit TumblingWindowAggregator(long long winSec)
        : windowSizeSec(max(1LL, winSec)) {}

    // Returns false if event arrived after window was already closed by watermark
    bool ingest(const string& key, long long value, long long eventTimeSec) {
        long long winStart = (eventTimeSec / windowSizeSec) * windowSizeSec;
        long long winEnd = winStart + windowSizeSec;

        if (winEnd <= currentWatermarkSec) {
            cout << "[LATE DROPPED] key=" << key << " eventTime=" << eventTimeSec
                 << " (window ended at " << winEnd << " <= watermark " << currentWatermarkSec << ")\n";
            return false;
        }

        WindowAgg& agg = state[key][winStart];
        agg.sum += value;
        agg.count += 1;
        return true;
    }

    vector<ClosedWindowResult> advanceWatermark(long long newWatermarkSec) {
        currentWatermarkSec = max(currentWatermarkSec, newWatermarkSec);
        vector<ClosedWindowResult> finalized;

        for (auto& [key, winMap] : state) {
            for (auto it = winMap.begin(); it != winMap.end();) {
                long long winStart = it->first;
                long long winEnd = winStart + windowSizeSec;
                if (winEnd <= currentWatermarkSec) {
                    finalized.push_back(ClosedWindowResult{
                        key, winStart, winEnd, it->second.sum, it->second.count
                    });
                    it = winMap.erase(it);
                } else {
                    ++it;
                }
            }
        }
        return finalized;
    }
};

// ============================================================
// 2. CDC Change Event Router (Cache + Search Index Sinks)
// ============================================================

enum class CdcOp { INSERT, UPDATE, DELETE };

struct CdcEvent {
    CdcOp op;
    string entityKey;
    string jsonPayload;
};

class CdcProjectionRouter {
private:
    unordered_map<string, string> cacheView;
    unordered_map<string, string> searchIndexView;

public:
    void applyCdcEvent(const CdcEvent& evt) {
        if (evt.op == CdcOp::INSERT || evt.op == CdcOp::UPDATE) {
            cacheView[evt.entityKey] = evt.jsonPayload;
            searchIndexView[evt.entityKey] = "INDEXED:" + evt.jsonPayload;
            cout << "[CDC UPSERT] key=" << evt.entityKey << " -> cache & search updated\n";
        } else if (evt.op == CdcOp::DELETE) {
            cacheView.erase(evt.entityKey);
            searchIndexView.erase(evt.entityKey);
            cout << "[CDC DELETE] key=" << evt.entityKey << " -> evicted from cache & search\n";
        }
    }

    bool hasInCache(const string& key) const {
        return cacheView.find(key) != cacheView.end();
    }
};

int main() {
    // 60-second tumbling windows
    TumblingWindowAggregator agg(60);

    // Events in window [120..180), arriving slightly out of order
    agg.ingest("latency_ms", 40, 135);
    agg.ingest("latency_ms", 60, 122); // Out-of-order earlier event inside same [120..180) window
    agg.ingest("latency_ms", 20, 150);

    // Watermark at 160 -> window [120..180) stays open because 180 > 160
    auto closed1 = agg.advanceWatermark(160);
    cout << "Closed windows at watermark=160: " << closed1.size() << "\n";

    // Watermark advances to 180 -> window [120..180) closes!
    auto closed2 = agg.advanceWatermark(180);
    for (const auto& w : closed2) {
        cout << "[WINDOW CLOSED] key=" << w.key << " [" << w.windowStartSec << ".." << w.windowEndSec
             << ") sum=" << w.sum << " count=" << w.count << "\n";
    }

    // Late event for already-closed [120..180) window is rejected
    agg.ingest("latency_ms", 99, 130);
    cout << "\n";

    // CDC sink projection demo
    CdcProjectionRouter cdc;
    cdc.applyCdcEvent(CdcEvent{CdcOp::INSERT, "product:10", "{\"name\":\"Keyboard\"}"});
    cdc.applyCdcEvent(CdcEvent{CdcOp::DELETE, "product:10", ""});
    cout << "product:10 in cache after CDC DELETE: " << cdc.hasInCache("product:10") << "\n";
    return 0;
}
```

---

## 3. Compile and Run

```bash
g++ -std=c++17 stream_window_cdc.cpp -o stream_window_cdc
./stream_window_cdc
```

---

## 4. Key C++ & SDE2 Walkthrough

- **Event-Time Window Bucketing (`(eventTimeSec / windowSizeSec) * windowSizeSec`):** Groups out-of-order events (`135s`, then `122s`, then `150s`) into their exact event-time window `[120..180)` regardless of arrival order.
- **Watermark Cutoff:** Once `watermarkSec` reaches `winEnd`, the window closes and late events past that watermark are cleanly rejected.
