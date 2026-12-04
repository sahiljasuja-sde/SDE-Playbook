---
title: "Database Sharding & Replication"
order: 1119
subsection: "HLD Concepts - Databases and Storage"
tags: [hld, system-design, topic-19]
---

# Database Sharding & Replication — Complete SDE2 Interview Guide

When a single database server can no longer store the entire dataset or sustain write throughput, you combine **Replication** (multiple copies of the same data for high availability and read scale) with **Sharding** (splitting data across multiple independent machines for horizontal write and storage scale).

You should be able to explain:
- **Replication topologies:** Single-Leader (Primary-Replica), Multi-Leader (Multi-Master), and Leaderless (Dynamo-style)
- **Synchronous vs. Asynchronous vs. Semi-Synchronous replication** (RPO/RTO durability vs. write latency)
- **Sharding strategies:** Range-Based, Hash/Modulo, Directory-Based, and Consistent Hashing
- **Shard Key selection criteria** (high cardinality, even distribution, query alignment) and avoiding **Celebrity / Hot Shards**
- Hard problems introduced by sharding: **Cross-shard joins**, **Distributed transactions (2PC / Saga)**, **Global secondary indexes**, and **Zero-downtime resharding**
- Follow-up questions an interviewer might ask

---

## 1. Replication Topologies & Sync Modes

```text
Single-Leader Replication:
  Client Write ---> [Primary] ===(WAL/Binlog stream)===> [Replica 1], [Replica 2]
  Client Read  ---> [Primary] or [Replica 1] or [Replica 2]

Multi-Leader Replication (Multi-Region Active-Active):
  US User ---> [US Primary] <===(Async Conflict Sync)===> [EU Primary] <--- EU User
```

| Replication Mode | Commit Behavior | Data Loss on Primary Crash (RPO) | Write Latency |
| :--- | :--- | :--- | :--- |
| **Synchronous** | Primary waits until $\ge 1$ standby writes WAL to disk before ACKing client | **Zero data loss** (`RPO = 0`) | Higher (adds cross-AZ/region network RTT) |
| **Asynchronous** | Primary ACKs client immediately after local WAL `fsync`; streams to replicas later | Unreplicated tail writes may be lost (`RPO > 0`) | Lowest |
| **Semi-Synchronous** | At least 1 standby acknowledges receiving WAL in memory; others are async | Near-zero (`RPO ~ 0` unless both crash simultaneously) | Balanced (1 cross-AZ RTT) |

---

## 2. Sharding Strategies Compared

| Strategy | How Shard Is Chosen | Pros | Cons / Failure Modes |
| :--- | :--- | :--- | :--- |
| **Range-Based** | `user_id` `[1..10M) -> S1`, `[10M..20M) -> S2` | Fast range queries (`BETWEEN`) on shard key | **Hotspot on latest shard** if key is monotonic (e.g., `created_at` or auto-increment ID) |
| **Hash-Based** | `hash(shard_key) % N` or Consistent Hashing | Uniform write & storage distribution across shards | Range queries require **scatter-gather** across all $N$ shards |
| **Directory-Based** | Lookup table `tenant_id -> shard_id` | Flexible per-tenant isolation (put big enterprise tenant on dedicated shard) | Lookup service becomes a critical dependency (must cache & replicate) |

---

## 3. Choosing a Good Shard Key & Solving Hot Shards

A good shard key has:
1. **High Cardinality:** Millions of distinct values (never shard by `country` or `boolean`).
2. **Even Access Distribution:** No single key dominates writes/reads.
3. **Query Isolation:** Most queries include the shard key in `WHERE` so the router hits **1 shard** instead of fanning out to all $N$ shards.

### Mitigating a Celebrity / Hot Shard
If a mega-merchant or celebrity user generates $100\times$ normal traffic on a single shard:
- **Key Salting / Compound Shard Key:** Append a random bucket suffix `merchant_id + "_" + (rand() % 16)` on writes so writes spread across 16 shards, and scatter-gather reads across those 16 shards.
- **Dedicated Tenant Isolation (Directory Sharding):** Move the mega-tenant onto its own dedicated hardware shard.

---

## 4. SDE2 Interview Follow-Up Questions & Answers

**Q1. How do you perform zero-downtime resharding when moving from 4 shards to 8 shards?**
Use **Dual-Write + Background Backfill + Shadow Read Verification**:
1. Provision the new 8-shard cluster.
2. Enable **dual writes** in the application/router (primary write to old 4-shard cluster, asynchronous/best-effort mirror write to new 8-shard cluster).
3. Run an idempotent **backfill job** copying historical rows from old shards to new shards (using timestamps/versions so backfill never overwrites newer dual-written rows).
4. Enable **shadow reads** (read from both, compare diffs in background logs without affecting user responses).
5. Cut over primary reads & writes to the 8-shard cluster, then stop dual writes and decommission old shards.

**Q2. How do Secondary Indexes work in a sharded database (Local vs. Global Secondary Index)?**
- **Local Secondary Index (Document-Partitioned):** Each shard indexes only its own local rows. Writes are fast (single-shard), but querying by a non-shard key (e.g., `WHERE email = ?` when sharded by `user_id`) requires **scatter-gather** across all $N$ shards.
- **Global Secondary Index (Term-Partitioned):** A separate index table partitioned by the secondary key (`email -> user_id, shard_id`). Reads hit 1 index shard + 1 data shard, while writes update both asynchronously or via distributed transactions.

**Q3. Why are cross-shard SQL `JOIN`s and distributed Two-Phase Commit (2PC) avoided at high scale?**
Cross-shard `JOIN`s stream massive intermediate row sets over the network, while **2PC** holds row locks across multiple shards for multiple network round-trips—and blocks indefinitely if the 2PC coordinator crashes after the `PREPARE` phase. Instead, colocate related entities under the same shard key (e.g., shard both `orders` and `order_items` by `user_id`) or use asynchronous **Sagas**.

**Q4. How do you generate globally unique, sortable primary keys across 64 independent database shards without a central bottleneck?**
Use **Snowflake IDs** (64-bit integer: `1 bit sign + 41 bits timestamp ms + 10 bits worker/shard ID + 12 bits per-ms sequence counter`) or **UUIDv7**—generating millions of collision-free, time-ordered IDs per second locally on each node with zero cross-shard coordination.

**Q5. What is Multi-Leader replication's biggest challenge, and when is it worth it?**
Concurrent updates to the same record in two regions create **write conflicts** (e.g., two users booking the last seat in US-East and EU-West simultaneously). It is worth using for geo-distributed collaborative apps (Google Docs/Figma) or local-first mobile apps using **CRDTs** or deterministic conflict resolution, whereas financial/inventory systems stick to single-leader per partition.

---

## 5. Quick Revision Sheet

| Concept | One-Line Summary |
| :--- | :--- |
| **Sync vs. Async Replication** | Zero data loss + RTT penalty vs. ultra-fast writes + potential RPO lag |
| **Range vs. Hash Sharding** | Fast range scans + hot-tail risk vs. even distribution + scatter-gather ranges |
| **Key Salting** | Appends `0..K-1` suffix to split a single celebrity hot key across $K$ shards |
| **Zero-Downtime Resharding** | Dual-write -> historical backfill -> shadow read diff -> traffic cutover |
| **Snowflake ID** | `[41b timestamp][10b nodeId][12b seq]` — lock-free distributed sortable IDs |

<!-- HLD_SUPPLEMENTAL_GUIDES_START -->

## Supplemental Deep Dives

## Supplemental Guide 25 — Database Sharding (Horizontal Scaling Across Nodes, Shard Keys & Resharding)

* **Category:** Database Fundamentals
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Shard Key Selection, Hotspots / Celebrity Problem, Cross-Shard Joins & Transactions, Rebalancing / Resharding

---

### [Topic 25] 1. Detailed Explanation

**Database sharding** is a form of **horizontal partitioning** where rows of a logical table are distributed across **multiple independent database instances ("shards")**, each holding a disjoint subset of data and serving reads/writes for its assigned keys.

#### Choosing a Shard Key (The Most Critical Decision)
A good shard key should have:
1. **High Cardinality:** Many distinct values (`user_id`, `tenant_id`, `order_id`), never a low-cardinality column like `country` (`10` values) or `is_paid` (`2` values).
2. **Even Write & Read Distribution:** Avoids **hot shards** (e.g., sharding messages by `channel_id` when one public broadcast channel has `50%` of all traffic).
3. **Query Alignment:** Most queries include the shard key so requests route directly to **one shard** (`O(1)` shard lookup) rather than scattering across all shards.

#### Resharding & Rebalancing Strategies
* **Modulo Hashing (`hash(key) % N`):** Changing `N` forces remapping nearly all keys—expensive during growth.
* **Consistent Hashing / Virtual Nodes (vnodes) or Logical Shard Buckets (e.g., `1,024` logical shards mapped onto `K` physical DB nodes):** Moving a subset of logical shards to a new physical node migrates only a fraction of data with minimal disruption.

---

### [Topic 25] 2. Example with Walkthrough

#### Scenario: Sharding a Multi-Tenant SaaS / E-Commerce Database by `tenant_id`
* Suppose we have `8` physical shards (`shard_0 .. shard_7`) and route via `shard_idx = hash(tenant_id) % 8` (or virtual bucket lookup).
* **Single-Shard Query:** `SELECT * FROM orders WHERE tenant_id = 't_884' AND order_id = 'o_19'` $\to$ router hashes `'t_884'` to `shard_5` and queries **only `shard_5`**.
* **Celebrity / Hot-Key Mitigation:** If one huge tenant `'t_mega'` generates `10x` normal load, either assign `'t_mega'` a dedicated shard/tier or salt hot keys (`tenant_id + "_" + (rand() % 4)`) for read/write fan-out when needed.

---

### [Topic 25] Interview Patterns & When to Apply
* **Be Ready for Cross-Shard Follow-Ups:** Whenever you propose sharding in an interview, proactively address:
  1. **Shard key choice & potential hot keys**
  2. **Cross-shard queries/aggregations** (scatter-gather + merge in app/query layer, or async denormalization/warehouse)
  3. **Cross-shard transactions** (avoid when possible via co-located shard keys; otherwise Saga / 2PC / outbox)
  4. **Resharding** (dual-write / backfill / cutover with logical buckets or consistent hashing)

---

### [Topic 25] Tradeoffs
| Sharding Benefit | Sharding Cost / Challenge |
| :--- | :--- |
| Scales total write QPS & dataset storage beyond one machine | Cross-shard `JOIN`s and `ORDER BY` become slow or unsupported natively |
| Limits blast radius if one shard degrades | Multi-shard ACID transactions require 2PC or Sagas (higher latency/complexity) |
| Smaller per-shard indexes fit better in RAM | Skewed keys create hot shards; resharding & schema changes require orchestration |

---

### [Topic 25] Interview Follow-Ups & Q&A
1. **Q: How do you execute a zero-downtime resharding (e.g., expanding from `8` shards to `16` shards) on a live database?**
   * **A:** Use logical shard buckets (e.g., `256` virtual buckets mapped to physical nodes) so you only move a subset of buckets to new nodes, or run **dual-writing + background backfill + verification/cutover** while keeping writes idempotent and tracking lag.
2. **Q: Why is a monotonically increasing `auto_increment` ID often a poor shard key for range sharding?**
   * **A:** All new `INSERT`s land on the **highest range shard**, turning it into a write bottleneck while older shards sit mostly idle for writes.

## Supplemental Guide 26 — Database Replication (Leader-Follower, Multi-Leader & Leaderless Quorums)

* **Category:** Database Fundamentals
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** WAL / Binlog Shipping, Sync vs Async Replication, Replication Lag, Quorum (`R + W > N`), Read-Your-Own-Writes

---

### [Topic 26] 1. Detailed Explanation

**Database replication** maintains copies of the same data across **multiple database nodes** to improve **read scalability**, **fault tolerance / availability**, and **geographic proximity to users**.

#### Three Main Replication Topologies
1. **Leader-Follower (Primary-Replica):**
   * All writes go to the **Leader (Primary)**, which appends changes to its log (**WAL / binlog**) and streams them to **Followers (Replicas)** to apply in order. Followers serve read queries and act as failover candidates.
   * **Synchronous vs. Asynchronous:** Synchronous waits for replica ACK before committing (stronger durability/zero-lag failover, higher write latency & availability risk if replica is down); asynchronous commits immediately on leader (low latency, non-zero **replication lag** and potential data loss on leader crash).
2. **Multi-Leader (Active-Active):**
   * Multiple nodes accept writes (e.g., one leader per region). Lower local write latency across regions, but **concurrent writes to the same record can conflict** (requiring Last-Write-Wins, CRDTs, custom merge logic, or conflict resolution).
3. **Leaderless / Quorum Replication (Dynamo-style):**
   * Client/coordinator sends reads/writes directly to `N` replicas; a write succeeds when `W` replicas acknowledge, and a read waits for `R` replicas (`R + W > N` ensures overlapping replicas for fresh reads, paired with **read repair**, **hinted handoff**, and **anti-entropy**).

---

### [Topic 26] 2. Example with Walkthrough

#### Scenario: Mitigating Replication Lag (`Read-Your-Own-Writes`)
1. User `u_42` updates their bio on the **Leader** (`lsn = 1050` / `updated_at = t1`).
2. User immediately reloads profile; load balancer routes `GET /users/42` to **Follower-2**, which has only replayed up to `lsn = 1020` (`200 ms` lag) $\to$ user sees old bio!
3. **Fixes:**
   * Always read a user's *own* profile/entity from the leader (or within a short window after a write).
   * Track the user's latest write watermark/LSN and only allow reading from a replica whose applied LSN `>= write_lsn` (otherwise route to leader or wait briefly).

---

### [Topic 26] Interview Patterns & When to Apply
* **Default Relational Pattern:** Start with **1 Leader + asynchronous/semi-synchronous Followers** across AZs for failover + read scaling, and explicitly call out **replication lag** and how you handle stale reads (`read-your-own-writes`, monotonic reads).
* **Multi-Region Writes:** Only introduce **Multi-Leader** or **Leaderless** replication when cross-region write latency or multi-region write availability is a core requirement—and immediately explain conflict handling.

---

### [Topic 26] Tradeoffs
| Replication Model | Strengths | Weaknesses / Tradeoffs |
| :--- | :--- | :--- |
| **Leader-Follower (Async)** | Fast local writes; scalable reads; straightforward single-writer state | Replication lag (stale reads); potential lost recent writes on leader failure |
| **Leader-Follower (Sync)** | Zero/minimal data loss on failover; stronger consistency | Slower writes; if sync replica is slow/down, writes can stall or fail |
| **Multi-Leader** | Low write latency across regions; survives single-region write outage | Write conflicts require resolution policies; added operational complexity |
| **Leaderless Quorum (`N, R, W`)** | High write/read availability & tunable consistency (`R + W > N`) | Background repair (`read repair` / `anti-entropy`) needed; stale reads possible if `R + W <= N` |

---

### [Topic 26] Interview Follow-Ups & Q&A
1. **Q: What is *monotonic read* consistency, and why can replicas violate it?**
   * **A:** If a user reads `v2` from `Replica-1` and then refreshes and hits `Replica-2` (which is lagging at `v1`), time appears to move backward for the user; pin a user's session/reads to a consistent replica or route to replicas caught up to at least the highest version seen.
2. **Q: In leaderless quorum replication with `N = 3, W = 2, R = 2`, can the system tolerate `1` node being down during writes and reads?**
   * **A:** Yes—`2` out of `3` nodes are still reachable for both writes (`W = 2`) and reads (`R = 2`), and `2 + 2 > 3` guarantees at least `1` overlapping node holds the latest write.

<!-- HLD_SUPPLEMENTAL_GUIDES_END -->

<!-- HLD_CODE_TAB -->

# C++ Sharded Database Router, Snowflake ID Generator & Hot-Key Salting — SDE2 LLD Implementation

We'll implement a thread-safe **Sharded Database Coordinator** in C++17 demonstrating:
1. **64-Bit Twitter Snowflake Distributed ID Generator** (`[41-bit timestamp][10-bit nodeId][12-bit sequence]`) with clock-rollback protection
2. **Hash-Based Shard Routing** across $N$ independent database shards
3. **Celebrity / Hot-Key Salting** (`writeSalted` across $K$ virtual sub-keys + `scatterGatherRead` across those $K$ shards)

---

## 1. Design

```text
SnowflakeIdGenerator (mutex)
 └── Generates monotonic 64-bit IDs without central DB auto_increment locks

ShardedDatabaseRouter
 ├── Shards[0..N-1]: independent key-value/table partitions
 ├── put(shardKey, id, data) -> routes deterministically to 1 shard
 ├── putHotKey(hotKey, saltBuckets, id, data) -> spreads writes across saltBuckets
 └── getHotKeyAll(hotKey, saltBuckets) -> scatter-gathers across saltBuckets
```

---

## 2. Complete C++17 Code (`sharded_db_snowflake.cpp`)

```cpp
#include <chrono>
#include <cstdint>
#include <iostream>
#include <mutex>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

// ============================================================
// 1. Distributed 64-Bit Snowflake ID Generator
// ============================================================

class SnowflakeIdGenerator {
private:
    static constexpr uint64_t CUSTOM_EPOCH_MS = 1704067200000ULL; // 2024-01-01 UTC
    static constexpr uint64_t NODE_BITS = 10;
    static constexpr uint64_t SEQ_BITS = 12;
    static constexpr uint64_t MAX_NODE_ID = (1ULL << NODE_BITS) - 1;
    static constexpr uint64_t MAX_SEQ = (1ULL << SEQ_BITS) - 1;

    mutable mutex mtx;
    uint64_t nodeId;
    uint64_t lastTimestampMs = 0;
    uint64_t sequence = 0;

    static uint64_t currentTimeMs() {
        using namespace chrono;
        return duration_cast<milliseconds>(system_clock::now().time_since_epoch()).count();
    }

public:
    explicit SnowflakeIdGenerator(uint64_t workerNodeId) : nodeId(workerNodeId) {
        if (nodeId > MAX_NODE_ID) {
            throw invalid_argument("Node ID exceeds 10-bit max (1023).");
        }
    }

    uint64_t nextId() {
        lock_guard<mutex> lk(mtx);
        uint64_t now = currentTimeMs();

        if (now < lastTimestampMs) {
            throw runtime_error("System clock moved backwards; refusing to generate duplicate ID.");
        }

        if (now == lastTimestampMs) {
            sequence = (sequence + 1) & MAX_SEQ;
            if (sequence == 0) {
                // Spin until next millisecond if >4096 IDs generated in same ms
                while ((now = currentTimeMs()) <= lastTimestampMs) {}
            }
        } else {
            sequence = 0;
        }

        lastTimestampMs = now;
        uint64_t elapsed = now - CUSTOM_EPOCH_MS;
        return (elapsed << (NODE_BITS + SEQ_BITS)) | (nodeId << SEQ_BITS) | sequence;
    }
};

// ============================================================
// 2. Sharded Storage Cluster with Hot-Key Salting
// ============================================================

struct DbShard {
    size_t shardIndex;
    unordered_map<string, vector<pair<uint64_t, string>>> rowsByPartitionKey;
    size_t totalWrites = 0;
};

class ShardedDatabaseCluster {
private:
    vector<DbShard> shards;

    static uint64_t hashKey(const string& key) {
        uint64_t h = 14695981039346656037ULL;
        for (unsigned char c : key) {
            h ^= static_cast<uint64_t>(c);
            h *= 1099511628211ULL;
        }
        return h;
    }

    size_t pickShard(const string& partitionKey) const {
        return static_cast<size_t>(hashKey(partitionKey) % shards.size());
    }

public:
    explicit ShardedDatabaseCluster(size_t numShards) {
        if (numShards == 0) throw invalid_argument("numShards must be >= 1");
        for (size_t i = 0; i < numShards; ++i) {
            shards.push_back(DbShard{i, {}, 0});
        }
    }

    // Standard single-shard write
    size_t insertRow(const string& shardKey, uint64_t rowId, const string& payload) {
        size_t sIdx = pickShard(shardKey);
        shards[sIdx].rowsByPartitionKey[shardKey].emplace_back(rowId, payload);
        shards[sIdx].totalWrites++;
        return sIdx;
    }

    // Salted write for celebrity/hot keys: spreads writes across `saltBuckets` shards
    size_t insertHotKeyRow(const string& hotKey, size_t saltBuckets,
                           uint64_t rowId, const string& payload) {
        size_t bucket = rowId % saltBuckets;
        string saltedKey = hotKey + "#salt_" + to_string(bucket);
        return insertRow(saltedKey, rowId, payload);
    }

    // Scatter-gather read across all salt buckets of a hot key
    vector<pair<uint64_t, string>> readHotKeyAll(const string& hotKey, size_t saltBuckets) const {
        vector<pair<uint64_t, string>> combined;
        for (size_t b = 0; b < saltBuckets; ++b) {
            string saltedKey = hotKey + "#salt_" + to_string(b);
            size_t sIdx = pickShard(saltedKey);
            const auto& mapRef = shards[sIdx].rowsByPartitionKey;
            auto it = mapRef.find(saltedKey);
            if (it != mapRef.end()) {
                combined.insert(combined.end(), it->second.begin(), it->second.end());
            }
        }
        return combined;
    }

    void printShardDistribution() const {
        cout << "--- Shard Write Distribution ---\n";
        for (const auto& s : shards) {
            cout << "  Shard-" << s.shardIndex << ": totalWrites=" << s.totalWrites << "\n";
        }
    }
};

int main() {
    SnowflakeIdGenerator idGen(/*workerNodeId=*/7);
    ShardedDatabaseCluster db(/*numShards=*/4);

    // Normal users route deterministically to 1 shard per user
    db.insertRow("user:101", idGen.nextId(), "Order A");
    db.insertRow("user:202", idGen.nextId(), "Order B");

    // Celebrity merchant receives 12 high-frequency orders -> salted across 4 buckets
    for (int i = 0; i < 12; ++i) {
        uint64_t id = idGen.nextId();
        db.insertHotKeyRow("merchant:mega_sale", /*saltBuckets=*/4, id,
                           "FlashSaleItem#" + to_string(i));
    }

    db.printShardDistribution();

    auto celebrityOrders = db.readHotKeyAll("merchant:mega_sale", 4);
    cout << "Scatter-gathered orders for celebrity merchant: " << celebrityOrders.size() << "\n";
    return 0;
}
```

---

## 3. Compile and Run

```bash
g++ -std=c++17 -pthread sharded_db_snowflake.cpp -o sharded_db_snowflake
./sharded_db_snowflake
```

---

## 4. Key C++ & SDE2 Walkthrough

- **Bit-Packed Snowflake ID (`(elapsed << 22) | (nodeId << 12) | sequence`):** Produces globally unique, time-sortable 64-bit keys at up to 4,096 IDs/ms per worker node with zero central database round-trips.
- **Hot-Key Salting + Scatter-Gather:** Distributes a single high-traffic tenant across multiple shards so one node never melts down under skewed write volume.
Topic 20: Bloom Filters
