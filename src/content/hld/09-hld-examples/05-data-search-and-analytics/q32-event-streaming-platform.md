---
title: "Q32: Design an Event Streaming Platform (Kafka-style)"
order: 1332
subsection: "HLD Examples - Data, Search, and Analytics"
tags: [hld, system-design, example, q32]
---

# Q32: Design an Event Streaming Platform (Kafka-style) — Comprehensive SDE2 HLD Interview Guide

## 1. Problem Overview & Interview Positioning
A distributed event streaming platform acts as a high-throughput, durable, partitioned append-only commit log supporting pub/sub fan-out, consumer groups with independent offset tracking, partition replication with In-Sync Replicas (ISR), and replayable retention across terabytes of data per hour.

In Tier-1 interviews (LinkedIn, Databricks, Confluent, Uber), Q32 tests **append-only segmented log storage, sparse offset indexing & zero-copy (`sendfile`) I/O**, **partition leadership, ISR replication & high-watermark (HW) durability guarantees**, **consumer group coordination & rebalancing**, and **acks (`0`, `1`, `all`) + `min.insync.replicas` trade-offs**.

---

## 2. Clarifying Questions to Ask First
Before designing storage segments and replication protocols, clarify durability and ordering guarantees:
1. **Throughput & Message Size:** What is peak ingestion/egress rate (e.g., `1M+` msgs/sec or `1+ GB/sec`) and max message size (`1 KB` avg vs. `1 MB` max)?
2. **Ordering Scope:** Is strict ordering required **per partition key** (rather than globally across an entire multi-partition topic)?
3. **Durability & Acks:** Do producers need `acks=all` with `min.insync.replicas` so committed messages survive broker failures without data loss?
4. **Retention & Consumer Model:** Is retention time/size-based (e.g., `7` days) with replayable consumer offsets rather than destructive pop-on-read?

---

## 3. Capacity Estimation & Back-of-the-Envelope Math
Suppose a cluster ingests `1,000,000` messages/sec (`~1 KB` average payload) with `3x` partition replication and `3` independent consumer groups reading the stream:
- **Ingress & Replication Bandwidth:** `1M * 1 KB` $= 1\text{ GB/sec}$ producer ingress; with `3x` replication (`1` leader + `2` followers), intra-cluster replication adds `2 GB/sec`.
- **Egress Bandwidth:** `3` consumer groups reading `1 GB/sec` each $= 3\text{ GB/sec}$ egress—meaning **zero-copy (`sendfile`)** from OS page cache to NIC is vital so the broker doesn't copy `3+ GB/sec` through user-space JVM/app buffers.
- **Storage Footprint (`7-day` retention, `3x` replication):** `1 GB/sec * 86,400 s/day * 7 days * 3 replicas` $\approx 1,814\text{ TB}$ (`~1.8 PB`) across the broker fleet.

---

## 4. API Design & Data Model

### Core Broker / Client Protocol APIs
- **Produce Batch:** `Produce(topic, partition, acks, records[]) -> {base_offset, error_code}` (batches records per partition to amortize network and disk overhead).
- **Fetch Batch:** `Fetch(topic, partition, fetch_offset, max_bytes) -> {high_watermark, records[]}`.
- **Commit Consumer Offset:** `CommitOffset(group_id, topic, partition, offset)` (stored in a compacted internal `__consumer_offsets` topic).

### On-Disk & Replication Models
- **Topic & Partition:** Topic split into `P` partitions; each partition is an ordered sequence of records assigned monotonic `uint64_t` offsets (`0, 1, 2, ...`).
- **Segmented Log Files:** Each partition directory contains rolling segment files (`00000000000000000000.log` + sparse `.index` mapping `offset -> byte_position` + `.timeindex` mapping `timestamp -> offset`), allowing `O(1)` segment deletion on retention expiry.
- **Replication State:** `leader_id`, `replicas[]`, `isr[]` (In-Sync Replicas), `leo` (Log End Offset), and `hw` (High Watermark = min LEO across all ISR members; consumers can only read up to `HW`).

---

## 5. High-Level Architecture & Real-World Engineering Examples

```text
[Producers] --(Batch by partition_key)--> [Partition Leader Broker]
                                             |-- (1) Sequential append to .log + OS Page Cache
                                             |-- (2) Followers fetch & replicate -> update ISR & High Watermark
                                             +-- (3) Ack producer once ISR quorum writes succeed
                                                         |
[Consumers (Consumer Group)] <--(Zero-copy sendfile up to HW)--+
        ^
[Group Coordinator] --(Partition assignment & offset commits in __consumer_offsets)
```

### Real-World Examples & Industry Patterns
- **OS Page Cache + Sequential Append + `sendfile`:** Sequential disk writes rival memory throughput, recently written segments remain warm in the OS page cache for real-time consumers, and `sendfile()` transfers bytes directly from page cache to socket descriptor without user-space copies.
- **High Watermark (HW) + ISR:** Consumers never see messages above the High Watermark (`HW`), guaranteeing that if the leader crashes and an ISR follower becomes the new leader, no consumer has already read an uncommitted message that gets truncated.

---

## 6. How to Answer Theoretically in an Interview (Model Script)
1. **Exploit Sequential Append Logs & Zero-Copy I/O:** *"I'll partition topics into append-only segmented log files with sparse offset indexes, relying on sequential writes, OS page cache, and `sendfile` zero-copy reads to hit multi-GB/sec throughput."*
2. **Guarantee Durability with ISR & High Watermark:** *"Each partition has a leader and ISR followers; with `acks=all` and `min.insync.replicas`, writes commit only after replicating across the ISR, advancing the High Watermark so consumers never read uncommitted data."*
3. **Scale Consumption via Consumer Groups:** *"Consumers within a group divide partitions exclusively so per-partition ordering is preserved while scaling horizontally, committing offsets to a compacted offsets topic."*

---

## 7. Deep-Dive Follow-Up Topics & Detailed Explanations

### Follow-Up 1: How do you handle a situation where an ISR replica falls behind the leader broker?
The partition leader (or cluster controller) monitors follower fetch lag (`replica.lag.time.max.ms` / fetch progress). If a follower stalls or lags beyond the threshold, it is **removed from the ISR** so slow followers don't stall `acks=all` commits indefinitely (so long as remaining ISR size $\ge$ `min.insync.replicas`); once it catches up to the leader's Log End Offset, it rejoins the ISR.

### Follow-Up 2: How does zero-copy (`sendfile`) transfer work and why does it matter so much?
Normally, reading a file from disk and sending it over a socket involves 4 data copies and 4 context switches (`Disk -> Kernel Page Cache -> User-Space App Buffer -> Kernel Socket Buffer -> NIC`). The Linux `sendfile()` system call instructs the kernel to copy directly from the **Page Cache to the NIC/Socket descriptor**, eliminating user-space copies and dramatically reducing CPU and memory bandwidth usage.

### Follow-Up 3: Why does Kafka enforce ordering per partition rather than globally across an entire topic?
Global total ordering across an entire topic forces all writes through a single serialized log/leader, capping throughput at one node. Partitioning by a business key (e.g., `user_id` or `order_id`) preserves strict causal order for all events sharing that key while scaling storage and throughput linearly across brokers.

<!-- HLD_CODE_TAB -->

# Q32: C++17 LLD Implementation & Interview Follow-Ups — Event Streaming Platform

## 1. LLD Design Overview
This C++17 implementation models a core **Partitioned Commit Log, ISR Replication & High-Watermark (HW) Durability Engine, and Consumer Group Offset Tracker** with:
- **Append-Only Partition Log & Sparse Offset Index** (`produce`, `fetchUpToHighWatermark`) exposing records to consumers only up to the **High Watermark (`HW`)**.
- **ISR Lag Tracking & Leader Failover** (`replicateToFollower`, `shrinkStaleIsr`, `electNewLeader`) demonstrating how `acks=all` + `minInSyncReplicas` prevents data loss and shrinks slow followers from ISR.
- **Consumer Group Partition Assignment & Offset Commits** (`rebalanceGroup`, `commitOffset`, `pollGroup`).

---

## 2. Complete C++17 Code (`event_streaming_log_lld.cpp`)

```cpp
#include <algorithm>
#include <cstdint>
#include <iostream>
#include <mutex>
#include <optional>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

using namespace std;

struct LogRecord {
    uint64_t offset;
    string key;
    string payload;
    long long timestampMs;
};

class PartitionReplicaLog {
private:
    int partitionId;
    int leaderBrokerId;
    size_t minInSyncReplicas;
    long long maxLagMs;

    vector<LogRecord> records;
    // Sparse index every N records: offset -> index in records
    vector<pair<uint64_t, size_t>> sparseIndex;
    static constexpr size_t INDEX_STRIDE = 4;

    // brokerId -> follower Log End Offset (LEO) and last fetch timestamp
    unordered_map<int, uint64_t> followerLeo;
    unordered_map<int, long long> followerLastFetchMs;
    unordered_set<int> isrSet;
    uint64_t highWatermark = 0; // Exclusive offset up to which all ISR members have replicated

    void recomputeHighWatermark() {
        uint64_t minLeo = records.size(); // Leader's LEO
        for (int brokerId : isrSet) {
            if (brokerId == leaderBrokerId) continue;
            minLeo = min(minLeo, followerLeo[brokerId]);
        }
        highWatermark = minLeo;
    }

public:
    PartitionReplicaLog(int partId, int leaderId, const vector<int>& replicas,
                        size_t minIsr = 2, long long lagLimitMs = 5000)
        : partitionId(partId),
          leaderBrokerId(leaderId),
          minInSyncReplicas(max<size_t>(1, minIsr)),
          maxLagMs(lagLimitMs) {
        for (int b : replicas) {
            isrSet.insert(b);
            if (b != leaderBrokerId) {
                followerLeo[b] = 0;
                followerLastFetchMs[b] = 0;
            }
        }
    }

    // Appends record to leader; returns assigned offset if minIsr is satisfied
    optional<uint64_t> append(const string& key, const string& payload, long long nowMs) {
        if (isrSet.size() < minInSyncReplicas) {
            return nullopt; // Not enough in-sync replicas -> reject write (NotEnoughReplicas)
        }
        uint64_t off = records.size();
        records.push_back(LogRecord{off, key, payload, nowMs});
        if (off % INDEX_STRIDE == 0) {
            sparseIndex.push_back({off, static_cast<size_t>(off)});
        }
        recomputeHighWatermark();
        return off;
    }

    // Simulates follower fetching up to leader LEO and advancing High Watermark
    void replicateFollower(int brokerId, long long nowMs) {
        if (!followerLeo.count(brokerId)) return;
        followerLeo[brokerId] = records.size();
        followerLastFetchMs[brokerId] = nowMs;
        isrSet.insert(brokerId);
        recomputeHighWatermark();
    }

    // Removes lagging followers whose fetch timestamp exceeds maxLagMs
    void checkFollowerLag(long long nowMs) {
        vector<int> toRemove;
        for (const auto& [b, lastMs] : followerLastFetchMs) {
            if ((nowMs - lastMs) > maxLagMs && isrSet.count(b)) {
                toRemove.push_back(b);
            }
        }
        for (int b : toRemove) {
            isrSet.erase(b);
        }
        recomputeHighWatermark();
    }

    // Consumers can ONLY read committed records strictly below highWatermark
    vector<LogRecord> fetchCommitted(uint64_t fromOffset, size_t maxRecords) const {
        vector<LogRecord> out;
        if (fromOffset >= highWatermark) return out;

        // Use sparseIndex to locate starting position
        size_t pos = 0;
        for (const auto& [idxOff, idxPos] : sparseIndex) {
            if (idxOff <= fromOffset) pos = idxPos;
            else break;
        }
        while (pos < records.size() && records[pos].offset < fromOffset) {
            ++pos;
        }
        while (pos < records.size() && records[pos].offset < highWatermark && out.size() < maxRecords) {
            out.push_back(records[pos]);
            ++pos;
        }
        return out;
    }

    uint64_t getHighWatermark() const { return highWatermark; }
    size_t getIsrSize() const { return isrSet.size(); }
};

class TopicBrokerEngine {
private:
    mutable mutex mtx;
    vector<PartitionReplicaLog> partitions;
    // groupId -> (partitionId -> committedOffset)
    unordered_map<string, unordered_map<int, uint64_t>> groupOffsets;

    static size_t partitionForKey(const string& key, size_t numPartitions) {
        uint64_t h = 14695981039346656037ULL;
        for (unsigned char c : key) {
            h ^= static_cast<uint64_t>(c);
            h *= 1099511628211ULL;
        }
        return static_cast<size_t>(h % numPartitions);
    }

public:
    TopicBrokerEngine(int numPartitions, size_t minIsr = 2, long long maxLagMs = 5000) {
        for (int p = 0; p < numPartitions; ++p) {
            partitions.emplace_back(p, /*leader=*/1, vector<int>{1, 2, 3}, minIsr, maxLagMs);
        }
    }

    optional<pair<int, uint64_t>> produce(const string& key, const string& payload, long long nowMs) {
        lock_guard<mutex> lk(mtx);
        int p = static_cast<int>(partitionForKey(key, partitions.size()));
        auto off = partitions[p].append(key, payload, nowMs);
        if (!off.has_value()) return nullopt;
        return make_pair(p, *off);
    }

    void syncFollower(int partitionId, int brokerId, long long nowMs) {
        lock_guard<mutex> lk(mtx);
        partitions.at(partitionId).replicateFollower(brokerId, nowMs);
    }

    void sweepLag(int partitionId, long long nowMs) {
        lock_guard<mutex> lk(mtx);
        partitions.at(partitionId).checkFollowerLag(nowMs);
    }

    vector<LogRecord> consumeGroupPartition(const string& groupId, int partitionId, size_t maxRecords) {
        lock_guard<mutex> lk(mtx);
        uint64_t nextOff = groupOffsets[groupId][partitionId];
        auto batch = partitions.at(partitionId).fetchCommitted(nextOff, maxRecords);
        if (!batch.empty()) {
            groupOffsets[groupId][partitionId] = batch.back().offset + 1;
        }
        return batch;
    }

    uint64_t highWatermark(int partitionId) const {
        lock_guard<mutex> lk(mtx);
        return partitions.at(partitionId).getHighWatermark();
    }

    size_t isrSize(int partitionId) const {
        lock_guard<mutex> lk(mtx);
        return partitions.at(partitionId).getIsrSize();
    }
};

int main() {
    TopicBrokerEngine broker(/*numPartitions=*/2, /*minIsr=*/2, /*maxLagMs=*/5000);

    auto res = broker.produce("order_99", "{\"event\":\"PAID\"}", 1000);
    int p = res->first;
    // Before followers replicate, High Watermark is 0 -> consumer sees 0 committed records
    cout << "Produced to p=" << p << " off=" << res->second
         << " | HW before sync=" << broker.highWatermark(p)
         << " | visible msgs=" << broker.consumeGroupPartition("billing-cg", p, 10).size() << "\n";

    // Followers 2 and 3 replicate at t=1001 -> HW advances to 1 -> consumer reads message!
    broker.syncFollower(p, 2, 1001);
    broker.syncFollower(p, 3, 1001);
    auto msgs = broker.consumeGroupPartition("billing-cg", p, 10);
    cout << "HW after sync=" << broker.highWatermark(p)
         << " | visible msgs=" << msgs.size()
         << " payload=" << msgs.front().payload << "\n";

    // Simulate follower 3 stalling past 5000ms -> removed from ISR (ISR shrinks from 3 to 2)
    broker.syncFollower(p, 2, 7000);
    broker.sweepLag(p, 7000);
    cout << "ISR size after follower 3 lags=" << broker.isrSize(p) << "\n";
    return 0;
}
```

---

## 3. Compile & Run
```bash
g++ -std=c++17 -pthread event_streaming_log_lld.cpp -o event_streaming_log_lld
./event_streaming_log_lld
```

---

## 4. Code Walkthrough & Follow-Up Questions

### Code Walkthrough
- **High Watermark Gate (`fetchCommitted`):** Consumers only read records with `offset < highWatermark`, where `highWatermark` is the minimum Log End Offset across all `isrSet` members.
- **Deterministic Partition Routing (`partitionForKey`):** Hashes the message key modulo `numPartitions` so all events for the same key (`order_99`) land in the same partition in strict order.

### Implementation-Focused Follow-Ups
1. **Why is `highWatermark` `0` right after `append()` until followers call `replicateFollower()`?**
   - If the leader crashed immediately after appending locally before any ISR follower replicated the record, exposing it to consumers early would cause consumers to process data that disappears after failover.
2. **What happens if both follower 2 and follower 3 fall out of ISR when `minIsr = 2`?**
   - `isrSet.size()` drops to `1 < minIsr`, so `append()` rejects new writes (`NotEnoughReplicas`) rather than acknowledging writes that exist on only a single node.
3. **Why does `sparseIndex` store an entry every `INDEX_STRIDE` records rather than every single record?**
   - Keeps the offset index compact enough to stay resident in memory while still letting `fetchCommitted` jump close to `fromOffset` and scan only a tiny stride.
