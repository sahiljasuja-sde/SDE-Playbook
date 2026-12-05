---
title: "Database Types & ACID Properties"
order: 1116
subsection: "HLD Concepts - Databases and Storage"
tags: [hld, system-design, topic-16]
---

# Database Types & ACID Properties — Complete SDE2 Interview Guide

Choosing the right storage engine—and understanding what guarantees your database actually enforces under concurrent load and crashes—is a core SDE2 skill. Interviewers expect you to map workload shapes to storage families (Relational, Key-Value, Document, Wide-Column, Graph, Time-Series, Vector/Search) and explain **ACID** and **Isolation Levels** with precision.

You should be able to explain:
- When to use Relational vs. Key-Value vs. Document vs. Wide-Column vs. Graph vs. Time-Series vs. Vector databases
- How **ACID** properties work under the hood (Write-Ahead Logging, MVCC, Locking, Constraints)
- Transaction Isolation Levels (`Read Uncommitted`, `Read Committed`, `Repeatable Read`, `Serializable`) and read phenomena (`Dirty Read`, `Non-Repeatable Read`, `Phantom Read`, `Write Skew`)
- Follow-up questions an interviewer might ask

---

## 1. Choosing the Right Database Type

| Database Family | Data Model & Engine | Primary Strengths | Best Fit Workloads | Examples |
| :--- | :--- | :--- | :--- | :--- |
| **Relational (RDBMS)** | Normalized tables, B+Trees, SQL, ACID transactions | Complex joins, strong consistency, constraints, mature tooling | Financial ledgers, orders, inventory, user accounts | PostgreSQL, MySQL |
| **Key-Value** | Hash/LSM key -> opaque value | Sub-millisecond point lookups, simple horizontal partitioning | Sessions, feature flags, caching, shopping carts | Redis, DynamoDB, RocksDB |
| **Document** | Semi-structured JSON/BSON documents | Flexible evolving schemas, nested object locality without joins | Product catalogs, user profiles, CMS content | MongoDB, Firestore |
| **Wide-Column** | Partition key + clustering columns, LSM-tree | Massive write throughput, linear horizontal scale, time-ordered range scans | Messaging history, IoT telemetry, activity feeds | Cassandra, ScyllaDB, HBase |
| **Graph** | Nodes, directed edges, properties | Fast multi-hop relationship traversals without expensive recursive SQL joins | Social networks, fraud rings, recommendation graphs | Neo4j, Amazon Neptune |
| **Time-Series** | Timestamp-indexed columnar/compressed chunks | High ingestion rate, automatic rollups, retention TTL policies | Metrics, APM monitoring, sensor streams | TimescaleDB, InfluxDB, Prometheus |
| **Search / Vector** | Inverted index + HNSW / IVF vector embeddings | Full-text fuzzy search, semantic similarity (`k-NN` / cosine) | E-commerce search, RAG / semantic retrieval | Elasticsearch, OpenSearch, pgvector, Milvus |

---

## 2. ACID Properties Under the Hood

1. **Atomicity (All-or-Nothing):** A transaction either commits completely or rolls back completely on failure. Implemented using a **Write-Ahead Log (WAL)** / undo log before modifying data pages.
2. **Consistency (Invariant Preservation):** Every committed transaction transitions the database from one valid state to another, enforcing schema constraints (`NOT NULL`, `UNIQUE`, foreign keys, `CHECK`).
3. **Isolation (Concurrency Control):** Concurrent transactions execute without corrupting each other's view—implemented via **Two-Phase Locking (2PL)** or **MVCC (Multi-Version Concurrency Control)**.
4. **Durability (Crash Survival):** Once `COMMIT` returns success to the client, data survives power loss via `fsync` of the WAL to non-volatile disk and synchronous replication.

---

## 3. SQL Isolation Levels & Concurrency Anomalies

| Isolation Level | Dirty Read | Non-Repeatable Read | Phantom Read | Write Skew | Typical Implementation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Read Uncommitted** | Possible | Possible | Possible | Possible | No read locks (rarely used) |
| **Read Committed** | Prevented | Possible | Possible | Possible | Statement-level MVCC snapshot (PostgreSQL default) |
| **Repeatable Read** | Prevented | Prevented | Prevented in PG/InnoDB* | Possible | Transaction-level MVCC snapshot (MySQL InnoDB default) |
| **Serializable** | Prevented | Prevented | Prevented | **Prevented** | Serializable Snapshot Isolation (SSI) or strict 2PL |

### What is "Write Skew"?
Under Snapshot Isolation (`Repeatable Read`), two concurrent transactions read an overlapping set of rows (e.g., two on-call doctors checking `COUNT(*) WHERE on_call = true` is `2`), and each updates *a different row* to `on_call = false`. Neither writes to the same row, so no write-write conflict triggers—yet the invariant (`at least 1 doctor on call`) is violated! Prevented via **`SELECT ... FOR UPDATE`** or **`Serializable`** isolation.

---

## 4. SDE2 Interview Follow-Up Questions & Answers

**Q1. How does MVCC (Multi-Version Concurrency Control) allow readers and writers not to block each other?**
Instead of overwriting a row in place and holding exclusive locks during reads, MVCC creates a new version of the row tagged with the creating transaction ID (`xmin`). Concurrent readers read the latest committed version visible as of their snapshot timestamp, so **readers never block writers and writers never block readers**. Background vacuuming/compaction cleans up obsolete row versions later.

**Q2. What is the difference between Pessimistic Locking (`SELECT FOR UPDATE`) and Optimistic Concurrency Control (OCC)?**
- **Pessimistic Locking:** Acquires row locks upfront before modifying (`SELECT balance FROM accounts WHERE id=1 FOR UPDATE`). Best when contention is high and retries are expensive.
- **Optimistic Concurrency Control:** Reads a `version` column without locking, and updates via `UPDATE accounts SET balance = 90, version = version + 1 WHERE id = 1 AND version = 5`. If `0 rows affected`, another transaction modified the row concurrently, so the caller retries. Best when contention is low.

**Q3. Why is the Write-Ahead Log (WAL) sequential I/O so much faster than updating B+Tree pages directly on commit?**
Updating B+Tree indexes requires random 4KB/8KB page writes scattered across disk. Appending transaction records sequentially to the end of the WAL minimizes disk seeks and batches dirty page flushes asynchronously in the background (`checkpointing`) while still guaranteeing crash recovery durability.

**Q4. When would you choose a Wide-Column store (Cassandra) over PostgreSQL?**
When write throughput exceeds what a single primary PostgreSQL node can sustain (e.g., hundreds of thousands of writes/sec of IoT telemetry or chat messages), access patterns are known upfront by `(partition_key, clustering_key)`, and you do not need multi-table ACID joins or ad-hoc secondary queries.

**Q5. Why does `REPEATABLE READ` in PostgreSQL prevent Phantom Reads, whereas the ANSI SQL-92 standard allows them?**
PostgreSQL implements `REPEATABLE READ` using **Snapshot Isolation**, freezing the transaction's view of the entire database at the start of its first statement—so newly inserted rows committed later by other transactions are never visible within that snapshot. However, Snapshot Isolation still permits **Write Skew**, which requires `SERIALIZABLE` (SSI).

**Q6. What happens if `fsync` is disabled on the WAL for higher throughput?**
The OS buffers WAL writes in volatile kernel page cache instead of flushing to physical NVMe/SSD. Throughput jumps dramatically, and normal process crashes survive (since OS kernel memory persists), **but a power outage or OS kernel panic loses recently committed transactions**, violating Durability.

---

## 5. Quick Revision Sheet

| Concept | One-Line Summary |
| :--- | :--- |
| **ACID** | Atomicity (WAL), Consistency (constraints), Isolation (MVCC/2PL), Durability (`fsync`) |
| **MVCC** | Stores multiple row versions so readers never block writers |
| **Write Skew** | Two concurrent TXs read same premise, update different rows, breaking invariant |
| **OCC vs. Pessimistic** | Version-column compare-and-swap (low contention) vs. `FOR UPDATE` locks (high contention) |
| **Polyglot Persistence** | RDBMS for core transactions, KV for cache/sessions, Wide-Column for massive writes |

<!-- HLD_SUPPLEMENTAL_GUIDES_START -->

## Supplemental Deep Dives

## Supplemental Guide 19 — Database Types (Relational, Key-Value, Document, Wide-Column, Graph, Time-Series, Search & Vector)

* **Category:** Database Fundamentals
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Access Patterns, Data Modeling, Polyglot Persistence, Storage Engines

---

### [Topic 19] 1. Detailed Explanation

Different data models and storage engines optimize for different **access patterns**, **consistency guarantees**, and **scale dimensions**:

1. **Relational (RDBMS — PostgreSQL, MySQL):** Tabular rows/columns with enforced schemas, foreign keys, joins, and multi-row ACID transactions. Ideal for structured transactional OLTP workloads (orders, ledgers, user accounts, inventory).
2. **Key-Value Stores (Redis, DynamoDB, RocksDB/etcd):** Lookup/write by primary key (`GET`/`PUT`/`DELETE`). Ultra-low latency (`sub-ms` in-memory or `ms` on LSM/B-tree storage) for sessions, caches, feature flags, and high-throughput point lookups.
3. **Document Stores (MongoDB, Couchbase):** Schema-flexible JSON/BSON documents grouped into collections; supports nested structures, secondary indexes, and rich document queries when entity shapes evolve rapidly.
4. **Wide-Column Stores (Cassandra, ScyllaDB, HBase):** Partitioned row keys + sorted clustering columns optimized for **high write throughput**, linear horizontal write scaling, and time/range scans within a partition (`WHERE partition_key = ? AND clustering_col > ?`).
5. **Graph Databases (Neo4j, Amazon Neptune):** First-class nodes, edges, and traversals (`friend-of-friend`, fraud rings, access graphs) where multi-hop joins in SQL would require costly recursive joins.
6. **Time-Series Databases (TimescaleDB, InfluxDB, Prometheus):** Append-heavy metrics/events indexed primarily by `(series_id, timestamp)` with downsampling, retention policies, and time-window aggregations.
7. **Search & Analytical / Vector Engines (Elasticsearch/OpenSearch, ClickHouse, pgvector/Qdrant):** Inverted indexes for full-text/faceted search, columnar storage for OLAP aggregations, and HNSW/IVF indexes for approximate nearest-neighbor (ANN) vector similarity.

---

### [Topic 19] 2. Example with Walkthrough

#### Scenario: Choosing Storage Across a Ride-Hailing / Commerce Platform
* **Users, Payments & Ledger:** Relational DB (`PostgreSQL`) — strict ACID balance updates and relational integrity.
* **Active Driver Locations & Surge/Rate Limiter:** In-memory Key-Value / Geospatial store (`Redis`) — high-frequency updates with TTLs and sub-millisecond reads.
* **High-Volume Chat Messages / Telemetry Events:** Wide-Column / Append-optimized store partitioned by `channel_id` or `device_id` and clustered by `message_id` / `timestamp`.
* **Product Catalog Search & Analytics:** Search index for keyword/facet queries + columnar warehouse/OLAP store for historical cohort analytics.

---

### [Topic 19] Interview Patterns & When to Apply
* **Start from Queries & Consistency, Not Buzzwords:** Always anchor database selection on **primary read/write queries**, **expected QPS & data volume**, and **transaction/consistency requirements**—defaulting to a strong relational database unless scale, write throughput, or data shape clearly demands another engine.

---

### [Topic 19] Tradeoffs
| Database Family | Best Fit | Weaknesses / Watchouts |
| :--- | :--- | :--- |
| **Relational (SQL)** | Complex joins, normalized schemas, strong multi-table ACID | Vertical write limits on a single primary; sharding adds complexity |
| **Key-Value** | Fast key lookups, caching, rate limits, sessions | Poor support for complex ad-hoc relational queries/joins |
| **Wide-Column** | Massive write throughput, time-ordered range scans per partition | Must model around queries; cross-partition queries/joins are costly |
| **Graph** | Deep relationship traversals (`3+` hops) | Horizontal scaling across heavily connected super-nodes is tricky |
| **Time-Series / OLAP** | Metrics, logs, analytical scans over billions of rows | Not tuned for high-concurrency small single-row OLTP updates |

---

### [Topic 19] Interview Follow-Ups & Q&A
1. **Q: When is a wide-column store like Cassandra/ScyllaDB a poor fit?**
   * **A:** When your workload relies on ad-hoc filtering across arbitrary non-key columns, heavy cross-partition aggregations/joins, or strict single-record linearizable transactions without tuning consistency levels.
2. **Q: What is *polyglot persistence*, and what operational cost does it introduce?**
   * **A:** Using specialized databases for different workloads within one system; it improves per-workload performance but multiplies operational toil, backup/DR complexity, and data synchronization challenges (requiring patterns like CDC/outbox).

## Supplemental Guide 20 — ACID Transactions & Isolation Levels

* **Category:** Database Fundamentals
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Write-Ahead Log (WAL), MVCC, Dirty/Non-Repeatable/Phantom Reads, Optimistic vs Pessimistic Locking

---

### [Topic 20] 1. Detailed Explanation

An **ACID transaction** groups one or more read/write operations into a logical unit with four guarantees:

1. **Atomicity ("All or Nothing"):** Either every write in the transaction commits durably or none take effect—if a crash or error happens mid-transaction, uncommitted changes are rolled back (`UNDO` / `WAL` recovery).
2. **Consistency:** Moves the database from one **valid state to another valid state**, enforcing all declared constraints (primary/unique keys, foreign keys, `CHECK` constraints, triggers).
3. **Isolation:** Ensures concurrent transactions do not interfere with one another in ways that violate consistency; governed by **isolation levels** (implemented via **MVCC** — Multi-Version Concurrency Control — and/or locks).
4. **Durability:** Once a transaction is **committed**, its changes survive power loss or crashes—typically achieved by flushing a **Write-Ahead Log (WAL)** record to non-volatile disk/replicated storage before acknowledging commit.

#### Key Concurrency Anomalies & Standard Isolation Levels
* **Dirty Read:** Reading uncommitted writes from another transaction that may later roll back.
* **Non-Repeatable Read:** Re-reading the same row within a transaction yields different values because another committed transaction updated it.
* **Phantom Read:** Re-running a range query (`WHERE balance > 100`) returns a different set of rows because another transaction inserted/deleted matching rows.

| Isolation Level | Dirty Read | Non-Repeatable Read | Phantom Read | Typical Mechanism |
| :--- | :--- | :--- | :--- | :--- |
| **Read Uncommitted** | Possible | Possible | Possible | No read locks / snapshot check |
| **Read Committed** | Prevented | Possible | Possible | Each statement sees snapshot of data committed before statement starts |
| **Repeatable Read** *(PG: snapshot; MySQL InnoDB: gap/next-key locks)* | Prevented | Prevented | Prevented *(in InnoDB via next-key locks; PG RR can still see write skew)* | MVCC snapshot at transaction start + locks |
| **Serializable** | Prevented | Prevented | Prevented | Strict 2PL, SSI (Serializable Snapshot Isolation), or serial execution |

---

### [Topic 20] 2. Example with Walkthrough

#### Scenario: Transferring `$100` from Account A to Account B
```sql
BEGIN;
  UPDATE accounts SET balance = balance - 100 WHERE id = 'A' AND balance >= 100;
  -- Verify 1 row affected before crediting B
  UPDATE accounts SET balance = balance + 100 WHERE id = 'B';
  INSERT INTO ledger_entries (tx_id, account_id, delta_cents)
  VALUES ('tx_901', 'A', -10000), ('tx_901', 'B', +10000);
COMMIT;
```

If the process crashes after deducting from A and before crediting B, recovery replays/rolls back via the WAL so neither balance is left half-updated (Atomicity), while balance >= 100 preserves non-negative balances (Consistency).

### [Topic 20] Interview Patterns & When to Apply

Financial Ledgers, Seat/Inventory Booking & Double-Spend Prevention: Explicitly state ACID transactions, idempotency keys, and conditional updates / pessimistic (SELECT ... FOR UPDATE) or optimistic (version column) concurrency control so two concurrent checkouts cannot over-sell the last seat or overdraw an account.Avoid Serializable Everywhere Unless Needed: Use Read Committed or Repeatable Read for general OLTP throughput, and reserve Serializable or explicit row/condition locks for high-contention balance/inventory invariants.

### [Topic 20] Tradeoffs

DimensionStronger Isolation (Repeatable Read / Serializable)Weaker Isolation (Read Committed)Anomaly ProtectionPrevents stale/inconsistent multi-read & write-skew anomaliesHigher throughput & less lock/abort contention; allows non-repeatable readsConcurrency & AbortsHigher lock waiting or serialization retries under contentionLower lock hold times; faster reads on MVCC snapshotsLatencyPotentially higher tail latency when contention spikesLower average latency for read/write workloads5. Interview Follow-Ups & Q&AQ: How does MVCC (Multi-Version Concurrency Control) allow readers and writers to proceed without blocking each other?A: Instead of overwriting rows in place and blocking readers, MVCC keeps multiple row versions tagged with transaction visibility timestamps/IDs; readers see a consistent historical snapshot while writers create a new version, with background garbage collection (VACUUM / purge) cleaning dead versions.Q: What is Write Skew, and can Snapshot Isolation alone allow it?A: Write skew happens when two concurrent transactions read overlapping data (e.g., checking that at least one on-call doctor remains) and each updates a disjoint row (each takes time off) so both commit even though the joint invariant is violated; standard Snapshot Isolation can allow write skew, whereas Serializable (SSI or locking) prevents it.
<!-- HLD_SUPPLEMENTAL_GUIDES_END -->

<!-- HLD_CODE_TAB -->

# C++ Transactional KV Store with Write-Ahead Log (WAL) & MVCC Snapshot Isolation — SDE2 LLD Implementation

We'll implement an in-memory **ACID Key-Value Storage Engine** in C++17 demonstrating:
1. **Write-Ahead Logging (WAL):** Appending `BEGIN`, `PUT`, `COMMIT`, and `ABORT` records prior to mutating visible state
2. **MVCC (Multi-Version Concurrency Control):** Storing version chains per key tagged with `commitTxId` so concurrent readers read consistent snapshots without blocking writers
3. **Optimistic Write-Write Conflict Detection (First-Committer-Wins):** Rejecting concurrent transactions that modify the same key after a newer version committed

---

## 1. Design

```text
MvccStorageEngine
 ├── WalLog: append-only vector<WalRecord> (BEGIN, WRITE, COMMIT, ABORT)
 ├── VersionedStore: key -> vector<VersionEntry createdByCommitTs, deleted} {value,>
 └── Transaction:
       ├── snapshotTs (captured at beginTransaction)
       ├── writeSet (buffered uncommitted writes -> invisible until commit)
       └── commit() -> checks write-write conflict -> appends WAL COMMIT -> publishes versions
```

---

## 2. Complete C++17 Code (`mvcc_wal_engine.cpp`)

```cpp
#include <cstdint>
#include <iostream>
#include <mutex>
#include <optional>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

enum class WalOp { BEGIN, PUT, COMMIT, ABORT };

struct WalRecord {
    uint64_t lsn;
    uint64_t txId;
    WalOp op;
    string key;
    string value;
};

struct RowVersion {
    string value;
    uint64_t commitTs;
};

class MvccDatabase {
private:
    mutable mutex mtx;
    uint64_t nextTxId = 1;
    uint64_t globalCommitClock = 0;
    uint64_t nextLsn = 1;

    vector<WalRecord> wal;
    unordered_map<string, vector<RowVersion>> versionChains;

    void appendWalLocked(uint64_t txId, WalOp op, const string& k = "", const string& v = "") {
        wal.push_back(WalRecord{nextLsn++, txId, op, k, v});
    }

public:
    class Transaction {
    private:
        MvccDatabase& db;
        uint64_t txId;
        uint64_t snapshotTs;
        unordered_map<string, string> writeBuffer;
        bool finished = false;

    public:
        Transaction(MvccDatabase& database, uint64_t id, uint64_t snapTs)
            : db(database), txId(id), snapshotTs(snapTs) {}

        ~Transaction() {
            if (!finished) {
                rollback();
            }
        }

        optional<string> get(const string& key) const {
            if (finished) throw runtime_error("Transaction already finished.");
            // Read-your-own-writes first
            auto wIt = writeBuffer.find(key);
            if (wIt != writeBuffer.end()) {
                return wIt->second;
            }
            return db.readAtSnapshot(key, snapshotTs);
        }

        void put(const string& key, const string& value) {
            if (finished) throw runtime_error("Transaction already finished.");
            writeBuffer[key] = value;
        }

        bool commit() {
            if (finished) return false;
            finished = true;
            return db.commitTransaction(txId, snapshotTs, writeBuffer);
        }

        void rollback() {
            if (finished) return;
            finished = true;
            db.abortTransaction(txId);
        }
    };

    Transaction beginTransaction() {
        lock_guard<mutex> lk(mtx);
        uint64_t id = nextTxId++;
        uint64_t snap = globalCommitClock;
        appendWalLocked(id, WalOp::BEGIN);
        return Transaction(*this, id, snap);
    }

    optional<string> readAtSnapshot(const string& key, uint64_t snapshotTs) const {
        lock_guard<mutex> lk(mtx);
        auto it = versionChains.find(key);
        if (it == versionChains.end()) return nullopt;

        // Find newest committed version with commitTs <= snapshotTs
        const auto& chain = it->second;
        for (auto rIt = chain.rbegin(); rIt != chain.rend(); ++rIt) {
            if (rIt->commitTs <= snapshotTs) {
                return rIt->value;
            }
        }
        return nullopt;
    }

    bool commitTransaction(uint64_t txId, uint64_t snapshotTs,
                           const unordered_map<string, string>& writeBuffer) {
        lock_guard<mutex> lk(mtx);

        // First-Committer-Wins check for Snapshot Isolation write-write conflicts
        for (const auto& [key, _] : writeBuffer) {
            auto it = versionChains.find(key);
            if (it != versionChains.end() && !it->second.empty()) {
                if (it->second.back().commitTs > snapshotTs) {
                    appendWalLocked(txId, WalOp::ABORT);
                    cout << "[TX " << txId << " ABORTED] Write-write conflict on key='" << key << "'\n";
                    return false;
                }
            }
        }

        // Write-Ahead Log entries before mutating visible MVCC chains
        for (const auto& [key, val] : writeBuffer) {
            appendWalLocked(txId, WalOp::PUT, key, val);
        }
        uint64_t newCommitTs = ++globalCommitClock;
        appendWalLocked(txId, WalOp::COMMIT);

        for (const auto& [key, val] : writeBuffer) {
            versionChains[key].push_back(RowVersion{val, newCommitTs});
        }
        cout << "[TX " << txId << " COMMITTED] at commitTs=" << newCommitTs << "\n";
        return true;
    }

    void abortTransaction(uint64_t txId) {
        lock_guard<mutex> lk(mtx);
        appendWalLocked(txId, WalOp::ABORT);
        cout << "[TX " << txId << " ROLLED BACK]\n";
    }

    size_t walSize() const {
        lock_guard<mutex> lk(mtx);
        return wal.size();
    }
};

int main() {
    MvccDatabase db;

    // Seed initial account balance = 1000
    {
        auto tx0 = db.beginTransaction();
        tx0.put("acct:sahil", "1000");
        tx0.commit();
    }

    // Start two concurrent transactions TX1 and TX2 at the same snapshotTs=1
    auto tx1 = db.beginTransaction();
    auto tx2 = db.beginTransaction();

    // TX1 updates balance to 1200 and commits
    tx1.put("acct:sahil", "1200");
    tx1.commit();

    // TX2 still sees its repeatable snapshot value ("1000")!
    cout << "TX2 snapshot read of acct:sahil = " << tx2.get("acct:sahil").value_or("NONE") << "\n";

    // TX2 tries to update the same key -> First-Committer-Wins aborts TX2
    tx2.put("acct:sahil", "800");
    tx2.commit();

    cout << "Total WAL records appended: " << db.walSize() << "\n";
    return 0;
}
```

---

## 3. Compile and Run

```bash
g++ -std=c++17 -pthread mvcc_wal_engine.cpp -o mvcc_wal_engine
./mvcc_wal_engine
```

---

## 4. Key C++ & SDE2 Walkthrough

- **Repeatable Snapshot Isolation (`rIt->commitTs <= snapshotTs`):** Even after `TX1` commits `"1200"`, `TX2` reads `"1000"` from its frozen snapshot without blocking or acquiring read locks.
- **RAII Auto-Rollback in `~Transaction()`:** If an exception is thrown mid-transaction before `commit()`, the destructor automatically records an `ABORT` in the WAL so partial uncommitted writes never leak.
Topic 17: SQL vs. NoSQL & Database Scaling Patterns
