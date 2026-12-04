---
title: "Q30: Design a Time-Series Database (InfluxDB Backend)"
order: 1330
subsection: "HLD Examples - Data, Search, and Analytics"
tags: [hld, system-design, example, q30]
---

# Q30: Design a Time-Series Database (InfluxDB Backend) — Comprehensive SDE2 HLD Interview Guide

## 1. Problem Overview & Interview Positioning
A time-series database (TSDB) ingests high-volume, append-only timestamped measurements (`(metric_name, tags/labels, timestamp, value)`—e.g., `10M` data points/sec) and executes fast time-range scans, aggregations (`AVG`, `MAX`, `PERCENTILE`), downsampling/rollups, and retention-based expiration.

In Tier-1 interviews (Uber, Databricks), Q30 tests **time-series compression (delta-of-delta timestamps & Gorilla XOR float encoding)**, **time-partitioned storage blocks/segments & retention sweeps**, **inverted tag/series indexing & high-cardinality trade-offs**, and **write-ahead logs (WAL) + immutable blocks for fast append & range queries**.

---

## 2. Clarifying Questions to Ask First
Before designing storage blocks and compression, clarify time-series workload characteristics:
1. **Ingestion Rate & Out-of-Order Window:** What is target points/sec (e.g., `10M` pts/sec), and how late can out-of-order points arrive (e.g., `1–15 minutes` late)?
2. **Tag Cardinality & Query Shape:** What is the expected number of active series (`metric + tag set`), and are queries mostly recent window aggregations (`last 1h / 24h`) or historical comparisons?
3. **Retention & Downsampling:** How long are raw high-resolution points kept vs. downsampled rollups (`1m`, `1h`), and are updates/deletes rare or unsupported except via retention/partition drops?
4. **Durability:** Is WAL durability required per batch/commit before acknowledging writes?

---

## 3. Capacity Estimation & Back-of-the-Envelope Math
Given `10,000,000` (`10M`) data points/sec:
- **Uncompressed Point Volume:** At `~32–64 bytes` per logical point (`series_id` + `timestamp` + `value`), `10M` pts/sec $\approx 320–640\text{ MB/sec}$ (`~27.6–55.3 TB/day` raw).
- **Compression Impact (Delta-of-Delta + Gorilla XOR):** Regular timestamps (`every 10s`) have near-zero delta-of-delta (`0` bits or a few bits), and slowly changing floats have many leading/trailing zero XOR bits—often compressing per-point storage down to `~1.5–4 bytes/point` (`~15–40 MB/sec` or `~1.3–3.5 TB/day` compressed!).
- **Time-Partitioned Retention:** Grouping blocks into discrete time windows (e.g., `1-hour` or `1-day` partitions/directories) lets expired data be dropped by unlinking/deleting entire partition files rather than scanning/rewriting petabytes.

---

## 4. API Design & Data Model

### Write & Query APIs
- **Write Points (Batch):** `POST /api/v1/tsdb/write` (`{"points": [{"metric": "cpu.usage", "tags": {"host": "h1", "az": "ap-south-1a"}, "ts_ms": 1733150000000, "val": 0.72}, ...]}`) $\rightarrow$ `204 No Content`.
- **Range Aggregation Query:** `GET /api/v1/tsdb/query?metric=cpu.usage&host=h1&start_ms=...&end_ms=...&step_sec=60&agg=AVG`.

### Core Data Models
- **Series Key / ID:** Canonical `metric_name` + sorted `tag_set` (`host=h1,az=ap-south-1a`) mapped to a compact `series_id`.
- **Time-Partitioned Block / Chunk:** Covers a bounded time window (`[start_ts, end_ts)`) for a `series_id`, storing compressed timestamp deltas, compressed float values, and block min/max/count summaries for fast pruning.
- **WAL (Write-Ahead Log):** Append-only durability log per shard/partition for crash recovery of un-flushed in-memory buffers.

---

## 5. High-Level Architecture & Real-World Engineering Examples

```text
[Producers / Agents] --(Batch points)--> [Ingestion Router (Shard by series_id / time)]
                                                |
                                                +--> [WAL (Durability on Disk)]
                                                +--> [Active Time-Window Buffer (In-Memory)]
                                                        | (Flush on window close / size)
                                                        v
                                        [Immutable Compressed Time Blocks]
                                         - Delta-of-delta timestamps
                                         - Gorilla XOR float values
                                         - Partitioned by time window (easy retention drop)
```

### Real-World Examples & Industry Patterns
- **Gorilla / TSDB Time-Series Compression:** Stores the first timestamp and value uncompressed in a block, then encodes subsequent timestamps via **delta-of-delta** (`(t_i - t_{i-1}) - (t_{i-1} - t_{i-2})`) and subsequent `double` values via **XOR with the previous value** (`v_i ^ v_{i-1}`), using compact bit-packing when deltas/XORs are small.
- **Time-Partitioned Segments for Retention:** Partitioning data into discrete time intervals makes expiring old data an `O(partitions)` directory/file drop instead of expensive row-by-row deletes or heavy compaction churn.

---

## 6. How to Answer Theoretically in an Interview (Model Script)
1. **Optimize for Append-Only Writes & Time-Range Scans:** *"Time-series data is mostly append-only and queried by time range, so I'll shard by series/time, write a WAL for durability, buffer in-memory per time window, and flush immutable compressed blocks."*
2. **Compress Timestamps & Floats Aggressively:** *"I'll use delta-of-delta encoding for regular timestamps and Gorilla XOR compression for floating-point values to shrink storage footprint by orders of magnitude."*
3. **Keep Retention & Cardinality Bounded:** *"I'll group blocks into time partitions so old data drops cleanly, downsample older windows, and guard against high-cardinality tag explosions."*

---

## 7. Deep-Dive Follow-Up Topics & Detailed Explanations

### Follow-Up 1: How do delta-of-delta timestamp encoding and Gorilla XOR float encoding work?
- **Delta-of-Delta Timestamps:** If samples arrive every `10,000 ms`, the first delta is `10,000`, the second delta is `10,000`, and the **delta-of-delta** is `0`—which can be encoded in a single `0` bit (`1` bit total instead of `64` bits!). Small non-zero delta-of-deltas use compact variable-bit prefixes.
- **Gorilla XOR Floats:** XORing the current `64-bit` IEEE-754 float with the previous float produces `0` wherever bits are identical. When consecutive values are close or identical, leading and trailing bits are `0`, so only the meaningful middle window of bits needs to be stored.

### Follow-Up 2: How do you achieve fast deletion/expiration of data older than 30 days?
Organize storage into **time-partitioned segments/directories** (e.g., daily or hourly partitions). When a partition's max timestamp falls outside the retention window (e.g., `> 30 days` old), delete/evict the entire partition file/block set directly rather than scanning and rewriting live blocks.

### Follow-Up 3: How do you handle out-of-order data points arriving a few minutes late?
Keep a bounded **out-of-order / late-arrival window** in the active mutable buffer/partition (or merge/compact late points into the target time block) before sealing/freezing historical blocks, rejecting points that arrive beyond the configured late-arrival grace bound.

<!-- HLD_CODE_TAB -->

# Q30: C++17 LLD Implementation & Interview Follow-Ups — Time-Series Database

## 1. LLD Design Overview
This C++17 implementation models a core **Time-Series Partitioned Block Engine with Delta-of-Delta Timestamp Compression, XOR Float Compression, Range Aggregation & Retention Sweep** with:
- **Delta-of-Delta Timestamp & XOR Float Block Compressor** (`TsBlock`) packing points into a time-windowed block and computing `AVG` / `MIN` / `MAX` over `[startMs, endMs]`.
- **Time-Partitioned Storage & Retention Eviction** (`ingestPoint`, `queryRangeAvg`, `evictOlderThan`) dropping expired time partitions cleanly.

---

## 2. Complete C++17 Code (`tsdb_gorilla_partition_lld.cpp`)

```cpp
#include <algorithm>
#include <cstdint>
#include <cstring>
#include <iostream>
#include <mutex>
#include <optional>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

static uint64_t doubleToBits(double v) {
    uint64_t bits = 0;
    memcpy(&bits, &v, sizeof(bits));
    return bits;
}

static double bitsToDouble(uint64_t bits) {
    double v = 0.0;
    memcpy(&v, &bits, sizeof(v));
    return v;
}

struct TsPoint {
    long long tsMs;
    double value;
};

struct CompressedSample {
    int64_t deltaOfDeltaTs; // (t_i - t_{i-1}) - prevDeltaTs
    uint64_t xorValueBits;  // bits(v_i) ^ bits(v_{i-1})
};

// Represents a compressed time-series block for one series within one time partition
class CompressedTsBlock {
public:
    long long baseTsMs = 0;
    double baseValue = 0.0;
    int64_t lastDeltaTs = 0;
    uint64_t lastValueBits = 0;
    size_t count = 0;
    long long minTsMs = 0;
    long long maxTsMs = 0;
    double sumVal = 0.0;
    double minVal = 0.0;
    double maxVal = 0.0;

    vector<TsPoint> rawPoints; // Kept for exact sub-range filtering in LLD simulation
    vector<CompressedSample> encodedSamples;

    void append(long long tsMs, double val) {
        uint64_t bits = doubleToBits(val);
        if (count == 0) {
            baseTsMs = minTsMs = maxTsMs = tsMs;
            baseValue = minVal = maxVal = val;
            sumVal = val;
            lastDeltaTs = 0;
            lastValueBits = bits;
            count = 1;
            rawPoints.push_back(TsPoint{tsMs, val});
            return;
        }

        int64_t deltaTs = static_cast<int64_t>(tsMs - maxTsMs);
        int64_t dod = (count == 1) ? 0 : (deltaTs - lastDeltaTs);
        uint64_t xorBits = bits ^ lastValueBits;

        encodedSamples.push_back(CompressedSample{dod, xorBits});
        rawPoints.push_back(TsPoint{tsMs, val});

        minTsMs = min(minTsMs, tsMs);
        maxTsMs = max(maxTsMs, tsMs);
        sumVal += val;
        minVal = min(minVal, val);
        maxVal = max(maxVal, val);
        lastDeltaTs = deltaTs;
        lastValueBits = bits;
        ++count;
    }

    size_t zeroDodCount() const {
        size_t z = 0;
        for (const auto& s : encodedSamples) {
            if (s.deltaOfDeltaTs == 0) ++z;
        }
        return z;
    }

    size_t zeroXorCount() const {
        size_t z = 0;
        for (const auto& s : encodedSamples) {
            if (s.xorValueBits == 0) ++z;
        }
        return z;
    }
};

class TimeSeriesDbEngine {
private:
    mutable mutex mtx;
    long long partitionDurationMs;

    // key: partitionId (nowMs / partitionDurationMs) -> (seriesKey -> CompressedTsBlock)
    unordered_map<long long, unordered_map<string, CompressedTsBlock>> partitions;

public:
    explicit TimeSeriesDbEngine(long long partDurationMs = 3600000) // 1 hour default
        : partitionDurationMs(max<long long>(1000, partDurationMs)) {}

    void ingest(const string& seriesKey, long long tsMs, double value) {
        lock_guard<mutex> lk(mtx);
        long long partId = tsMs / partitionDurationMs;
        partitions[partId][seriesKey].append(tsMs, value);
    }

    optional<double> queryAvg(const string& seriesKey, long long startMs, long long endMs) const {
        lock_guard<mutex> lk(mtx);
        long long startPart = startMs / partitionDurationMs;
        long long endPart = endMs / partitionDurationMs;

        double totalSum = 0.0;
        size_t totalPts = 0;

        for (long long p = startPart; p <= endPart; ++p) {
            auto pIt = partitions.find(p);
            if (pIt == partitions.end()) continue;
            auto sIt = pIt->second.find(seriesKey);
            if (sIt == pIt->second.end()) continue;

            const auto& blk = sIt->second;
            // Fast block-level skip if block doesn't overlap [startMs, endMs]
            if (blk.maxTsMs < startMs || blk.minTsMs > endMs) continue;

            for (const auto& pt : blk.rawPoints) {
                if (pt.tsMs >= startMs && pt.tsMs <= endMs) {
                    totalSum += pt.value;
                    ++totalPts;
                }
            }
        }

        if (totalPts == 0) return nullopt;
        return totalSum / static_cast<double>(totalPts);
    }

    // Drops entire expired time partitions (retention policy)
    size_t applyRetentionCutoff(long long cutoffMs) {
        lock_guard<mutex> lk(mtx);
        long long cutoffPart = cutoffMs / partitionDurationMs;
        size_t droppedPartitions = 0;
        for (auto it = partitions.begin(); it != partitions.end(); ) {
            if (it->first < cutoffPart) {
                it = partitions.erase(it);
                ++droppedPartitions;
            } else {
                ++it;
            }
        }
        return droppedPartitions;
    }

    size_t zeroDodInPartition(long long partId, const string& seriesKey) const {
        lock_guard<mutex> lk(mtx);
        return partitions.at(partId).at(seriesKey).zeroDodCount();
    }

    size_t zeroXorInPartition(long long partId, const string& seriesKey) const {
        lock_guard<mutex> lk(mtx);
        return partitions.at(partId).at(seriesKey).zeroXorCount();
    }
};

int main() {
    // 1-hour partitions (3,600,000 ms)
    TimeSeriesDbEngine tsdb(3600000);
    string series = "cpu.load{host=web-1,region=ap-south-1}";

    // Regular 10s (10,000 ms) timestamps starting at 1,000,000 ms
    tsdb.ingest(series, 1000000, 0.40);
    tsdb.ingest(series, 1010000, 0.40); // identical value -> xor=0
    tsdb.ingest(series, 1020000, 0.45); // regular 10s interval -> delta-of-delta=0
    tsdb.ingest(series, 1030000, 0.55); // regular 10s interval -> delta-of-delta=0

    long long part0 = 1000000 / 3600000;
    cout << "Partition 0 -> zeroDodSamples=" << tsdb.zeroDodInPartition(part0, series)
         << " | zeroXorSamples=" << tsdb.zeroXorInPartition(part0, series) << "\n";

    auto avg = tsdb.queryAvg(series, 1000000, 1030000);
    cout << "AVG [1000000..1030000] = " << avg.value_or(-1.0) << "\n";

    // Ingest an old point in partition 0 and evict partitions before t=2,000,000,000
    size_t dropped = tsdb.applyRetentionCutoff(2000000000LL);
    cout << "Dropped expired partitions=" << dropped << "\n";
    (void)bitsToDouble(0);
    return 0;
}
```

---

## 3. Compile & Run
```bash
g++ -std=c++17 -pthread tsdb_gorilla_partition_lld.cpp -o tsdb_gorilla_partition_lld
./tsdb_gorilla_partition_lld
```

---

## 4. Code Walkthrough & Follow-Up Questions

### Code Walkthrough
- **`CompressedTsBlock::append`:** Records `deltaOfDeltaTs` (`(tsMs - maxTsMs) - lastDeltaTs`) after the second sample and `doubleToBits(val) ^ lastValueBits` for float compression.
- **`applyRetentionCutoff`:** Removes entire partition maps whose `partId < cutoffPart`, demonstrating fast partition-level retention sweeps.

### Implementation-Focused Follow-Ups
1. **Why is `deltaOfDeltaTs` `0` on the third point (`1020000`) when timestamps are `1000000`, `1010000`, `1020000`?**
   - The first interval (`1010000 - 1000000`) is `10,000 ms` (`lastDeltaTs = 10,000`), and the second interval (`1020000 - 1010000`) is also `10,000 ms`, so `10,000 - 10,000 = 0`.
2. **In `queryAvg`, why check `blk.maxTsMs < startMs || blk.minTsMs > endMs`?**
   - Lets the query engine skip an entire block immediately if its timestamp range does not overlap `[startMs, endMs]`.
3. **Why use `memcpy` (`doubleToBits`) rather than casting `reinterpret_cast<uint64_t*>(&v)`?**
   - Using `memcpy` into `uint64_t` avoids strict-aliasing undefined behavior in C++ when inspecting the underlying IEEE-754 bit pattern of a `double`.
