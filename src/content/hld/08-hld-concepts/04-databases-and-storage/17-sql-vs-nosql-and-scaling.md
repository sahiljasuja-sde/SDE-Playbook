---
title: "SQL vs. NoSQL & Database Scaling Patterns"
order: 1117
subsection: "HLD Concepts - Databases and Storage"
tags: [hld, system-design, topic-17]
---

# SQL vs. NoSQL & Database Scaling Patterns — Complete SDE2 Interview Guide

In almost every SDE2 system design interview, you must justify choosing SQL vs. NoSQL (or a hybrid of both) and walk through the exact scaling progression as data size and QPS grow from thousands to hundreds of millions of users.

You should be able to explain:
- Schema-on-write (SQL) vs. schema-on-read / access-pattern-driven modeling (NoSQL)
- Normalization (3NF) vs. Denormalization tradeoffs (join cost vs. write amplification & duplicate drift)
- The stepwise **Database Scaling Ladder**: Vertical -> Indexing/Query Tuning -> Caching -> Read Replicas -> Connection Pooling -> Vertical Partitioning -> Horizontal Sharding -> CQRS/Archive
- Follow-up questions an interviewer might ask

---

## 1. SQL vs. NoSQL Decision Matrix

| Dimension | SQL (Relational — PostgreSQL, MySQL) | NoSQL (DynamoDB, Cassandra, MongoDB, Redis) |
| :--- | :--- | :--- |
| **Schema** | Rigid, enforced on write (`ALTER TABLE` migrations) | Flexible / schemaless (fields vary per item) |
| **Relationships & Joins** | Native multi-table `JOIN`s and foreign keys | Denormalized / embedded data; joins pushed to app tier |
| **Transactions** | Multi-row, multi-table ACID transactions | Single-item / single-partition atomicity (limited cross-item TX) |
| **Horizontal Write Scale** | Harder (requires sharding middleware/app routing) | Native distributed partitioning out of the box |
| **Query Flexibility** | Rich ad-hoc queries (`GROUP BY`, `HAVING`, window functions) | Optimized for predefined primary/partition key access patterns |

---

## 2. The Database Scaling Ladder (Step-by-Step)

```text
Stage 1: Single RDBMS + Proper Indexes + Connection Pool (handles up to ~5K–15K QPS)
   |
Stage 2: Read-Aside Cache (Redis) + Read Replicas (offloads 80–95% read traffic)
   |
Stage 3: Vertical Partitioning (split heavy BLOBs/logs or separate domain DBs per service)
   |
Stage 4: Horizontal Sharding (partition large tables across N independent DB shards)
   |
Stage 5: CQRS + Cold Archival (move >1yr old rows to S3/Parquet; separate read projections)
```

---

## 3. Normalization vs. Denormalization

- **Normalized (3NF):** Store `user_name` once in `users` and reference `user_id` in `orders`. Zero data duplication and trivial updates, but reads require a `JOIN`.
- **Denormalized:** Copy `user_name` and `shipping_city` directly onto the `orders` document/row. Reads require zero joins (fast even across shards), at the cost of extra storage and background fan-out updates if a user changes their name.

---

## 4. SDE2 Interview Follow-Up Questions & Answers

**Q1. Why do teams often start with PostgreSQL even for large-scale systems, and when do they finally migrate a table to NoSQL?**
Modern PostgreSQL with proper indexes, partitioning, Redis caching, and read replicas handles tens of thousands of QPS and multi-terabyte datasets while preserving ACID guarantees and ad-hoc querying. Teams migrate specific tables to DynamoDB/Cassandra when **sustained write throughput** saturates a single primary node's disk/WAL IOPS or when datasets grow to tens/hundreds of terabytes with simple key-range access patterns.

**Q2. What is Vertical Partitioning (Functional Decomposition) vs. Horizontal Partitioning (Sharding)?**
- **Vertical Partitioning:** Splitting columns or tables by feature/domain—for example, moving `product_description_html` and `high_res_metadata` out of the hot `products` table into `product_details`, or splitting `users_db` and `orders_db` across separate database servers.
- **Horizontal Partitioning (Sharding):** Splitting *rows* of the same table across multiple database instances (e.g., `orders_shard_0` .. `orders_shard_15`).

**Q3. What is CQRS (Command Query Responsibility Segregation), and when does it shine?**
CQRS separates the **Write Model** (normalized, strongly consistent RDBMS handling commands) from one or more **Read Models** (denormalized views in Elasticsearch, Redis, or read-optimized tables updated asynchronously via CDC/Kafka). It shines when write invariants are complex while read queries require heavy filtering, full-text search, or multi-entity aggregations.

**Q4. Why does adding Read Replicas fail to solve high write load?**
Every write committed on the Primary must still be replicated and replayed by *every* Read Replica! Adding more read replicas only scales read capacity—and can actually add slight replication/network overhead on the Primary. Scaling writes requires **sharding** or **write-batching / queues**.

**Q5. How do you model a Many-to-Many relationship (e.g., Users <-> Groups) in NoSQL without joins?**
Maintain two denormalized tables/collections updated together (or via async events):
1. `UserGroups` partitioned by `user_id` (answers *"Which groups is User X in?"*)
2. `GroupMembers` partitioned by `group_id` (answers *"Who are the members of Group Y?"*)

---

## 5. Quick Revision Sheet

| Concept | One-Line Summary |
| :--- | :--- |
| **SQL Strengths** | ACID transactions, normalized schemas, arbitrary `JOIN`s & aggregations |
| **NoSQL Strengths** | Native horizontal write sharding, flexible schemas, predictable key lookups |
| **Vertical Partitioning** | Splits columns/domains onto separate tables or DB instances |
| **CQRS** | Separates normalized transactional write DB from denormalized async read views |

<!-- HLD_SUPPLEMENTAL_GUIDES_START -->

## Supplemental Deep Dives

## Supplemental Guide 21 — SQL vs. NoSQL

* **Category:** Database Fundamentals
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Relational Modeling, Schemaless / Flexible Schema, Horizontal Scaling, Joins & Denormalization

---

### [Topic 21] 1. Detailed Explanation

**SQL (Relational)** databases organize data into structured **tables (rows and columns)** with fixed schemas, relational constraints, SQL querying, and ACID transactions.

**NoSQL ("Not Only SQL")** is an umbrella term for **non-relational** databases (key-value, document, wide-column, graph) that often trade rigid relational joins or cross-table ACID for **flexible schemas**, **high write/read throughput**, or **horizontal partitioning** across commodity nodes.

#### Key Dimensions of Comparison
1. **Schema & Relationships:** SQL enforces relational integrity (`FOREIGN KEY`) and supports ad-hoc `JOIN`s across normalized tables; NoSQL stores denormalized, nested, or query-keyed records where joins are typically avoided or performed at the application layer.
2. **Transactions:** Modern SQL databases provide strong multi-row/multi-table ACID transactions; NoSQL engines vary widely—some support single-partition or multi-document ACID, while others prioritize high availability and tunable consistency (`eventual` or `quorum`).
3. **Scaling Model:** SQL scales vertically on a primary node (and horizontally via read replicas or sharding/NewSQL); many NoSQL systems are built from the ground up around **hash/range partitioning** across distributed clusters.

---

### [Topic 21] 2. Example with Walkthrough

#### Scenario: User Profiles, Orders & Product Reviews
* **Relational (PostgreSQL) Fit:** `users`, `orders`, `order_items`, and `payments` have clear foreign-key relationships, require `SUM`/`JOIN` queries for billing/reporting, and need atomic multi-row updates during order placement.
* **NoSQL (Document / Wide-Column) Fit:** A flexible user-activity or catalog-attribute store where each item has varying optional attributes or where `100k+` writes/sec arrive keyed by `user_id` + `event_ts` with simple point or prefix lookups.

---

### [Topic 21] Interview Patterns & When to Apply
* **Don't Pick NoSQL Just for "Scale":** A well-indexed SQL database with read replicas and caching easily handles tens of thousands of QPS and hundreds of GBs to terabytes of data. Choose NoSQL when you have **massive write scale / high-cardinality partitioning**, **schema-less/evolving documents**, **key-value or wide-column access patterns**, or **graph traversal** needs—and explicitly state how you handle relationships and consistency.

---

### [Topic 21] Tradeoffs
| Dimension | SQL (Relational) | NoSQL (Document / KV / Wide-Column) |
| :--- | :--- | :--- |
| **Query Flexibility** | Rich ad-hoc filtering, sorting, aggregations, and `JOIN`s | Best when queries match primary/partition/index keys; joins limited/costly |
| **Schema Evolution** | Requires explicit migrations (`ALTER TABLE`, online DDL care at scale) | Flexible/evolving attributes per record |
| **Multi-Record ACID** | Native, mature across tables/rows | Often scoped to single key/document/partition or tuned for eventual consistency |
| **Horizontal Sharding** | Requires shard-key planning or distributed SQL engine | Often native partition/ring distribution out of the box |

---

### [Topic 21] Interview Follow-Ups & Q&A
1. **Q: Why do engineers often *denormalize* data even inside a SQL database?**
   * **A:** To eliminate expensive multi-table `JOIN`s on hot read paths (e.g., storing `author_name` alongside a post or precomputing a summary count), trading extra write maintenance and potential staleness for faster, simpler reads.
2. **Q: What are NewSQL / distributed SQL databases (like Spanner, CockroachDB, TiDB, YugabyteDB)?**
   * **A:** Databases that combine **SQL relational semantics and distributed ACID transactions** with **automatic horizontal sharding and replication** across nodes, typically using Raft/Paxos consensus and synchronized/bounded clocks—at the cost of higher network coordination latency on distributed writes.

## Supplemental Guide 22 — Database Scaling (Vertical, Read Replicas, Caching, Partitioning & Sharding)

* **Category:** Database Fundamentals
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Vertical vs Horizontal Scaling, Read/Write Splitting, Connection Pooling, Hotspots, Backpressure

---

### [Topic 22] 1. Detailed Explanation

As read/write QPS or dataset size grows beyond a single database instance, scaling progresses through distinct layers:

1. **Query & Index Optimization + Connection Pooling:** Fix missing indexes, `N+1` queries, and full table scans first; use a connection pooler (`PgBouncer`, proxy pool) because each raw DB connection consumes memory/OS processes and can exhaust DB limits (`max_connections`) under high concurrency.
2. **Vertical Scaling (Scale Up):** Add more vCPUs, RAM (to keep hot working set/buffer pool in memory), and faster NVMe IOPS to the existing node. Simple, zero app changes, but hits hardware ceilings and remains a single-node write limit.
3. **Read Replicas (Scale Reads):** Route `SELECT` queries to asynchronous/semi-synchronous read replicas while keeping writes on the primary. Helps read-heavy workloads (`80/20` or `95/5` read/write ratios) but does **not** increase single-primary write capacity or shrink total single-node dataset size.
4. **Caching Layer (Redis / Memcached):** Absorb repeated hot reads before they hit the database.
5. **Sharding / Horizontal Partitioning (Scale Writes & Storage):** Split rows across multiple independent database shards by a **shard key** so both write throughput and total storage scale out across nodes.

---

### [Topic 22] 2. Example with Walkthrough

#### Scenario: Scaling a Database from `1,000` QPS to `50,000` Read QPS & `15,000` Write QPS
* **Step 1 (`1,000` QPS):** Single PostgreSQL primary with proper B-tree indexes and connection pooling.
* **Step 2 (`15,000` Read QPS, `1,500` Write QPS):** Add `3` read replicas + Redis cache for hot profiles/feeds; route reads to replicas/cache and writes to primary.
* **Step 3 (`50,000` Read QPS, `15,000` Write QPS, `8 TB` data):** Single primary write IOPS and disk size become the bottleneck $\to$ **shard** tables across `8` physical database instances using a well-distributed shard key (e.g., `tenant_id` or `user_id`).

---

### [Topic 22] Interview Patterns & When to Apply
* **Incremental Scaling Narrative:** In interviews, don't jump straight to 64-shard clusters on day one—show *why* vertical scaling + indexes + read replicas + caching are sufficient up to a point, and *what exact bottleneck* (write IOPS, storage size > single disk/node, or replication lag) triggers sharding.

---

### [Topic 22] Tradeoffs
| Scaling Strategy | What It Solves | What It Does NOT Solve (or Introduces) |
| :--- | :--- | :--- |
| **Vertical Scaling** | Fast initial relief for CPU/RAM/IOPS bottlenecks | Hardware ceiling, higher cost per unit, single-node SPOF without HA |
| **Read Replicas** | Offloads read QPS & isolates analytical/heavy reads | Does not scale primary writes; introduces **replication lag** (stale reads) |
| **Sharding** | Scales total write throughput & dataset storage horizontally | Cross-shard joins/transactions, resharding complexity, hot shard keys |

---

### [Topic 22] Interview Follow-Ups & Q&A
1. **Q: Why can opening `10,000` direct client connections to PostgreSQL hurt performance instead of helping?**
   * **A:** Each connection allocates backend memory/process overhead and increases CPU context-switching and lock contention; pooling connections through a connection pooler keeps active DB backends right-sized to CPU cores while queueing excess client requests cleanly.
2. **Q: How does *replication lag* affect a user who just updated their profile and immediately refreshes the page?**
   * **A:** If the read hits a lagging replica that hasn't received the WAL update yet, the user sees stale data; mitigate via **read-your-own-writes** (routing recent reads for that user to primary or tracking a minimum LSN/timestamp).

<!-- HLD_SUPPLEMENTAL_GUIDES_END -->

<!-- HLD_CODE_TAB -->

# C++ Read/Write Split Router with Lag-Aware Replica Selection & CQRS Projector — SDE2 LLD Implementation

We'll implement a thread-safe **Database Read/Write Router & CQRS Read-Model Projector** in C++17 demonstrating:
1. **Primary vs. Read Replica Routing** (routing all writes to Primary and load-balancing reads across healthy replicas)
2. **Replication-Lag Awareness** (`maxAcceptableLagMs`—falling back to Primary if replicas lag behind or if the user requires **Read-Your-Own-Writes** immediately after a mutation)
3. **CQRS Async Denormalized View Projection** updating a fast key-value read model from primary write events

---

## 1. Design

```text
ReadWriteDbRouter
 ├── PrimaryNode (authoritative writes + fallback reads)
 ├── ReplicaNodes[] (each tracks replicationLagMs & healthy flag)
 ├── writeOrder(order) -> writes to Primary + updates Read-Your-Own-Writes session lease
 └── readOrder(orderId, sessionId, nowMs):
       ├── If within readYourOwnWritesWindow -> route to Primary (zero stale reads!)
       └── Else pick healthy replica with lagMs <= maxLagMs (fallback to Primary if all lag)
```

---

## 2. Complete C++17 Code (`rw_split_cqrs_router.cpp`)

```cpp
#include <iostream>
#include <mutex>
#include <optional>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

struct OrderEntity {
    string orderId;
    string userId;
    string status;
    long long updatedAtMs;
};

struct DbReplica {
    string name;
    bool healthy = true;
    long long replicationLagMs = 0;
    unordered_map<string, OrderEntity> store;
};

class ReadWriteSplitRouter {
private:
    mutable mutex mtx;
    DbReplica primary{"Primary-AZ1", true, 0, {}};
    vector<DbReplica> replicas;
    long long maxAcceptableLagMs;
    long long readYourOwnWritesWindowMs;
    size_t rrCursor = 0;

    // Tracks last write timestamp per userId for Read-Your-Own-Writes consistency
    unordered_map<string, long long> lastUserWriteMs;

    // CQRS denormalized read model: userId -> order count & latest status
    unordered_map<string, pair<int, string>> cqrsUserOrderSummary;

public:
    ReadWriteSplitRouter(long long maxLagMs = 200, long long ryowWindowMs = 1000)
        : maxAcceptableLagMs(maxLagMs), readYourOwnWritesWindowMs(ryowWindowMs) {
        replicas.push_back(DbReplica{"Replica-AZ2", true, 30, {}});
        replicas.push_back(DbReplica{"Replica-AZ3", true, 45, {}});
    }

    void setReplicaLag(size_t idx, long long lagMs, bool healthy = true) {
        lock_guard<mutex> lk(mtx);
        if (idx < replicas.size()) {
            replicas[idx].replicationLagMs = lagMs;
            replicas[idx].healthy = healthy;
        }
    }

    void writeOrder(const OrderEntity& order) {
        lock_guard<mutex> lk(mtx);
        primary.store[order.orderId] = order;
        lastUserWriteMs[order.userId] = order.updatedAtMs;

        // Project into CQRS denormalized read summary
        auto& summary = cqrsUserOrderSummary[order.userId];
        summary.first += 1;
        summary.second = order.orderId + ":" + order.status;

        cout << "[WRITE -> " << primary.name << "] order=" << order.orderId
             << " status=" << order.status << "\n";
    }

    // Simulates async replication catching up to Primary
    void syncReplicas() {
        lock_guard<mutex> lk(mtx);
        for (auto& r : replicas) {
            if (r.healthy && r.replicationLagMs <= maxAcceptableLagMs) {
                r.store = primary.store;
            }
        }
    }

    pair<string, optional<OrderEntity>> readOrder(const string& orderId,
                                                  const string& requesterUserId,
                                                  long long nowMs) {
        lock_guard<mutex> lk(mtx);

        // 1. Guarantee Read-Your-Own-Writes immediately after a user mutation
        auto wIt = lastUserWriteMs.find(requesterUserId);
        if (wIt != lastUserWriteMs.end() &&
            (nowMs - wIt->second) <= readYourOwnWritesWindowMs) {
            auto oIt = primary.store.find(orderId);
            return {primary.name + " (RYOW-Sticky)",
                    oIt != primary.store.end() ? optional<OrderEntity>(oIt->second) : nullopt};
        }

        // 2. Select healthy replica within acceptable replication lag
        size_t n = replicas.size();
        for (size_t i = 0; i < n; ++i) {
            size_t idx = (rrCursor + i) % n;
            auto& rep = replicas[idx];
            if (rep.healthy && rep.replicationLagMs <= maxAcceptableLagMs) {
                rrCursor = (idx + 1) % n;
                auto oIt = rep.store.find(orderId);
                return {rep.name,
                        oIt != rep.store.end() ? optional<OrderEntity>(oIt->second) : nullopt};
            }
        }

        // 3. Fallback to Primary if all replicas lag or are unhealthy
        auto oIt = primary.store.find(orderId);
        return {primary.name + " (Lag-Fallback)",
                oIt != primary.store.end() ? optional<OrderEntity>(oIt->second) : nullopt};
    }

    string getCqrsUserSummary(const string& userId) const {
        lock_guard<mutex> lk(mtx);
        auto it = cqrsUserOrderSummary.find(userId);
        if (it == cqrsUserOrderSummary.end()) return "No orders";
        return "totalOrders=" + to_string(it->second.first) + ", latest=" + it->second.second;
    }
};

int main() {
    ReadWriteSplitRouter router(/*maxLagMs=*/200, /*ryowWindowMs=*/1000);

    router.writeOrder(OrderEntity{"ORD-501", "user_sahil", "CONFIRMED", 1000});

    // Immediate read at t=1200ms by same user -> routed to Primary for Read-Your-Own-Writes!
    auto [src1, ord1] = router.readOrder("ORD-501", "user_sahil", 1200);
    cout << "[READ t=1200ms] routedTo=" << src1
         << " status=" << (ord1 ? ord1->status : "MISSING") << "\n";

    // Sync replicas and read after RYOW window (t=2500ms) -> served from healthy Replica
    router.syncReplicas();
    auto [src2, ord2] = router.readOrder("ORD-501", "user_sahil", 2500);
    cout << "[READ t=2500ms] routedTo=" << src2
         << " status=" << (ord2 ? ord2->status : "MISSING") << "\n";

    // Both replicas fall behind (>200ms lag) -> safely falls back to Primary
    router.setReplicaLag(0, 950);
    router.setReplicaLag(1, 1200);
    auto [src3, ord3] = router.readOrder("ORD-501", "user_sahil", 3000);
    cout << "[READ high-lag] routedTo=" << src3 << "\n";

    cout << "[CQRS View] " << router.getCqrsUserSummary("user_sahil") << "\n";
    return 0;
}
```

---

## 3. Compile and Run

```bash
g++ -std=c++17 -pthread rw_split_cqrs_router.cpp -o rw_split_cqrs_router
./rw_split_cqrs_router
```

---

## 4. Key C++ & SDE2 Walkthrough

- **Read-Your-Own-Writes (RYOW) Session Window:** Solves the classic bug where a user updates their profile or places an order on Primary and immediately reloads the page against a lagging replica only to see their old state missing.
- **Replication Lag Circuit Breaker:** Automatically stops routing reads to replicas whose `replicationLagMs > maxAcceptableLagMs`, preventing stale reads during replication spikes.
Topic 18: Database Indexes & Table Partitioning
