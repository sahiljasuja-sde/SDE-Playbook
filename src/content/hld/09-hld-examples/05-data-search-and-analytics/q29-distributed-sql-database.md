---
title: "Q29: Design a Distributed SQL Database (Spanner-like)"
order: 1329
subsection: "HLD Examples - Data, Search, and Analytics"
tags: [hld, system-design, example, q29]
---

# Q29: Design a Distributed SQL Database (Spanner-like) — Comprehensive SDE2 HLD Interview Guide

## 1. Problem Overview & Interview Positioning
A distributed SQL database provides **ACID transactions, relational SQL querying, horizontal range/hash partitioning, cross-region replication via consensus groups (Raft/Paxos), and serializability / external consistency** across a distributed cluster—combining relational ergonomics with distributed scale and fault tolerance[cite: 21, 27].

In Tier-1 interviews (Google, CockroachDB, Databricks), Q29 is an advanced distributed systems question: it tests **range partitioning / splits & consensus replication groups (Raft/Paxos per shard/range)**, **Multi-Version Concurrency Control (MVCC) & snapshot reads without read locks**, **Two-Phase Commit (2PC) across consensus groups for multi-shard transactions**, and **clock uncertainty / TrueTime / Hybrid Logical Clocks (HLC) for ordering and external consistency**[cite: 21, 27].

---

## 2. Clarifying Questions to Ask First
Before designing ranges, MVCC, and transaction commits, clarify consistency and query scope:
1. **Consistency & Isolation Level:** Is **serializability / external consistency** (linearizability across transactions) required, or snapshot isolation/read-committed?
2. **Transaction Scope & Regions:** Will transactions span **multiple shards/ranges** or **multiple geographic regions**, and what is target read/write latency?
3. **Partitioning Strategy:** Do we use **range partitioning** (great for range scans/ordered keys, needs split/merge on hot ranges) or **hash partitioning** (even distribution, loses range locality)?
4. **SQL Workload:** Point lookups/OLTP transactions, analytical scans, or mixed HTAP?

---

## 3. Capacity Estimation & Back-of-the-Envelope Math
Suppose a distributed SQL cluster stores `50 TB` of relational data across `500` ranges/shards (`~100 GB` per logical range before replication), each replicated across `3` or `5` replicas in a Raft/Paxos consensus group (`1,500–2,500` replica partitions across the cluster):
- **Consensus Group Write Path:** A single-range write commits once replicated to a **majority quorum** of that range's Raft group (`2` of `3` or `3` of `5` replicas)—meaning survival tolerates `1` of `3` (or `2` of `5`) replica failures in that range without losing committed data.
- **Multi-Range Transaction Overhead:** A transaction touching `3` ranges requires coordinating locks/MVCC intents across those `3` Raft groups (e.g., via 2PC where each participant is a Raft-replicated group), adding extra network round-trips compared to a single-range transaction—so **single-range / co-located transactions** are dramatically faster than cross-range distributed transactions.

---

## 4. API Design & Data Model

### SQL / Transaction Interface
- Execute SQL statements/transactions (`BEGIN`, `SELECT`, `INSERT`/`UPDATE`/`DELETE`, `COMMIT`, `ROLLBACK`) over a SQL protocol/gRPC layer that compiles plans into **KV / MVCC range operations** routed by partition/range key.

### Core Storage & Consensus Models
- **Range / Shard Metadata:** Maps key ranges `[start_key, end_key)` $\rightarrow$ `range_id`, `raft_group_members[]`, `leader_hint`, `split_point`.
- **MVCC Versioned Keys:** `(user_key, commit_ts)` $\rightarrow$ `value` (or `write_intent` / `tombstone`), allowing historical snapshot reads at timestamp `T` without blocking concurrent writers.
- **Raft / Consensus Log:** Monotonic `log_index`, `term`, command payload (write intent, commit, lease/split)—replicated to a quorum before applying to the local LSM/B-Tree engine[cite: 21, 27].

---

## 5. High-Level Architecture & Real-World Engineering Examples

```text
[SQL Client] ---> [SQL Planner & Transaction Coordinator]
                     |-- Routes key ranges via Range Directory
                     |-- Single-range write -> Raft group leader -> quorum commit
                     +-- Multi-range txn -> 2PC across participating Raft groups
                                             |
                                             v
                    [Storage Nodes (Raft Group Replicas + MVCC + LSM/B-Tree)]
```

### Real-World Examples & Industry Patterns
- **Spanner & CockroachDB Architecture:** Partition sorted keys into contiguous **ranges/tablets**, replicate each range with **Raft/Paxos**, maintain **MVCC** versions for non-blocking consistent reads, and coordinate multi-range transactions with **2PC** backed by consensus groups so neither the transaction coordinator nor a single participant becomes a single point of failure.
- **MVCC Snapshot Reads:** Readers at read timestamp `ts` read the latest committed version `<= ts` without acquiring shared read locks that would block writers (or vice versa).

---

## 6. How to Answer Theoretically in an Interview (Model Script)
1. **Partition Keys & Replicate via Consensus:** *"I'll partition sorted keys into ranges/shards and replicate each range using a Raft/Paxos consensus group so range durability and leader failover are automatic."*
2. **Use MVCC & 2PC Over Consensus:** *"I'll use MVCC versions so consistent snapshot reads don't contend on read locks, and for multi-range transactions I'll run Two-Phase Commit where each participant is a Raft-replicated group."*
3. **Mind Clock Uncertainty & Hot Ranges:** *"I'll account for clock skew/uncertainty (TrueTime bounds or HLC) when assigning timestamps, and split or rebalance hot key ranges dynamically."*

---

## 7. Deep-Dive Follow-Up Topics & Detailed Explanations

### Follow-Up 1: How do you execute consistent multi-region / multi-version reads without acquiring read locks?
Using **MVCC (Multi-Version Concurrency Control)** with read timestamps: each write creates a version stamped with its commit timestamp, and a read at timestamp `T` simply inspects versions with `commit_ts <= T` (waiting briefly only if an in-flight transaction has a tentative timestamp near `T` that could commit before `T`). Because old versions are retained until GC/compaction, readers and writers don't block each other on reads.

### Follow-Up 2: How do you prevent 2PC from becoming a single point of failure when a participant node crashes?
Wrap each 2PC transaction participant inside a **fault-tolerant Raft/Paxos consensus group** (and replicate transaction state). If a single replica node inside a participant group crashes, the remaining majority quorum of that Raft group continues participating in prepare/commit decisions and recovers state cleanly.

### Follow-Up 3: Why do distributed SQL databases care about clock skew / TrueTime / Hybrid Logical Clocks (HLC)?
Physical clocks on separate machines can drift by milliseconds to tens of milliseconds; if Transaction A commits on Node 1 with local clock `100.005s` and Transaction B starts on Node 2 with local clock `100.002s` (behind by `3ms`), naive wall-clock ordering can violate causal/external order. Bounded-uncertainty clocks (TrueTime `[earliest, latest]`) or **Hybrid Logical Clocks (HLC)** preserve causal ordering and handle uncertainty intervals safely.

<!-- HLD_CODE_TAB -->

# Q29: C++17 LLD Implementation & Interview Follow-Ups — Distributed SQL Database

## 1. LLD Design Overview
This C++17 implementation models a core **MVCC Key-Value / Range Engine with Snapshot Reads, Write Intents & Two-Phase Commit (2PC) Across Partitions** with:
- **MVCC Versioned Store** (`putIntent`, `commitIntent`, `abortIntent`, `readAtTimestamp`) supporting non-blocking snapshot reads at a given `readTs` and write-write conflict detection on overlapping active intents.
- **Two-Phase Commit Coordinator (`executeTwoPcTransaction`)** preparing multiple keys/partitions first and committing or aborting all of them atomically.

---

## 2. Complete C++17 Code (`distributed_sql_mvcc_2pc_lld.cpp`)

```cpp
#include <cstdint>
#include <iostream>
#include <map>
#include <mutex>
#include <optional>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

struct MvccVersion {
    uint64_t commitTs;
    string value;
    bool deleted = false;
};

struct WriteIntent {
    string txnId;
    uint64_t prepareTs;
    string value;
    bool deleted = false;
};

class DistributedMvcc2PcEngine {
private:
    mutable mutex mtx;
    uint64_t clockTs = 100;
    uint64_t txnSeq = 1;

    // key -> sorted map of commitTs -> MvccVersion
    unordered_map<string, map<uint64_t, MvccVersion>> committedVersions;
    // key -> active uncommitted write intent (if any)
    unordered_map<string, WriteIntent> activeIntents;

public:
    uint64_t nextTimestamp() {
        lock_guard<mutex> lk(mtx);
        return ++clockTs;
    }

    // Snapshot read at readTs: ignores intents and returns latest committed version <= readTs
    optional<string> readSnapshot(const string& key, uint64_t readTs) const {
        lock_guard<mutex> lk(mtx);
        auto kIt = committedVersions.find(key);
        if (kIt == committedVersions.end()) return nullopt;

        const auto& verMap = kIt->second;
        auto it = verMap.upper_bound(readTs); // First entry with commitTs > readTs
        if (it == verMap.begin()) return nullopt;
        --it; // Latest entry with commitTs <= readTs
        if (it->second.deleted) return nullopt;
        return it->second.value;
    }

    // Phase 1 (Prepare): acquires write intents for all mutations in txn
    bool prepareTransaction(const string& txnId,
                            const vector<pair<string, string>>& writes,
                            uint64_t prepareTs) {
        lock_guard<mutex> lk(mtx);
        // Check for conflicting write intents held by another transaction
        for (const auto& [k, _] : writes) {
            auto it = activeIntents.find(k);
            if (it != activeIntents.end() && it->second.txnId != txnId) {
                return false; // Write-write conflict
            }
        }
        // Check for newer committed version than prepareTs (write skew / snapshot conflict)
        for (const auto& [k, _] : writes) {
            auto vIt = committedVersions.find(k);
            if (vIt != committedVersions.end() && !vIt->second.empty()) {
                uint64_t latestCommit = vIt->second.rbegin()->first;
                if (latestCommit > prepareTs) {
                    return false;
                }
            }
        }
        for (const auto& [k, val] : writes) {
            activeIntents[k] = WriteIntent{txnId, prepareTs, val, false};
        }
        return true;
    }

    // Phase 2A (Commit): promotes prepared intents to MVCC versions at commitTs
    void commitTransaction(const string& txnId,
                           const vector<pair<string, string>>& writes,
                           uint64_t commitTs) {
        lock_guard<mutex> lk(mtx);
        for (const auto& [k, val] : writes) {
            auto iIt = activeIntents.find(k);
            if (iIt != activeIntents.end() && iIt->second.txnId == txnId) {
                committedVersions[k][commitTs] = MvccVersion{commitTs, val, false};
                activeIntents.erase(iIt);
            }
        }
    }

    // Phase 2B (Abort): cleans up prepared intents on failure
    void abortTransaction(const string& txnId, const vector<pair<string, string>>& writes) {
        lock_guard<mutex> lk(mtx);
        for (const auto& [k, _] : writes) {
            auto iIt = activeIntents.find(k);
            if (iIt != activeIntents.end() && iIt->second.txnId == txnId) {
                activeIntents.erase(iIt);
            }
        }
    }

    // Orchestrates 2PC across multiple keys/partitions
    bool runTwoPhaseCommit(const vector<pair<string, string>>& writes, bool forceAbort = false) {
        uint64_t prepTs = nextTimestamp();
        string txnId = "txn_" + to_string([&]() {
            lock_guard<mutex> lk(mtx);
            return ++txnSeq;
        }());

        if (!prepareTransaction(txnId, writes, prepTs)) {
            return false;
        }
        if (forceAbort) {
            abortTransaction(txnId, writes);
            return false;
        }
        uint64_t commitTs = nextTimestamp();
        commitTransaction(txnId, writes, commitTs);
        return true;
    }
};

int main() {
    DistributedMvcc2PcEngine db;

    // Txn 1 writes x="v1", y="100" at ts ~101..102
    bool ok1 = db.runTwoPhaseCommit({{"x", "v1"}, {"y", "100"}}, false);
    // Txn 2 updates x="v2", y="200" at ts ~103..104
    bool ok2 = db.runTwoPhaseCommit({{"x", "v2"}, {"y", "200"}}, false);

    // Aborted Txn 3 does not leak partial writes
    bool ok3 = db.runTwoPhaseCommit({{"x", "v3_aborted"}, {"y", "999"}}, /*forceAbort=*/true);

    cout << "ok1=" << ok1 << " ok2=" << ok2 << " ok3(aborted)=" << ok3 << "\n";
    cout << "Snapshot read of x at ts=102 -> " << db.readSnapshot("x", 102).value_or("<NONE>") << "\n";
    cout << "Snapshot read of x at ts=105 -> " << db.readSnapshot("x", 105).value_or("<NONE>") << "\n";
    return 0;
}
```

---

## 3. Compile & Run
```bash
g++ -std=c++17 -pthread distributed_sql_mvcc_2pc_lld.cpp -o distributed_sql_mvcc_2pc_lld
./distributed_sql_mvcc_2pc_lld
```

---

## 4. Code Walkthrough & Follow-Up Questions

### Code Walkthrough
- **Snapshot Lookup (`readSnapshot`):** Uses `upper_bound(readTs)` on `map<uint64_t, MvccVersion>` and steps back one iterator to find the latest version committed at or before `readTs`.
- **Two-Phase Commit (`runTwoPhaseCommit`):** Reserves `activeIntents` across all keys in `prepareTransaction` before committing any of them in `commitTransaction`, or rolling all intents back in `abortTransaction`.

### Implementation-Focused Follow-Ups
1. **In `readSnapshot`, why does `upper_bound(readTs)` followed by `--it` find the right version?**
   - `upper_bound(readTs)` points to the first version strictly greater than `readTs`; stepping back by one gives the largest key `<= readTs` (assuming `it != verMap.begin()`).
2. **Why check `latestCommit > prepareTs` inside `prepareTransaction`?**
   - Prevents a transaction with an older snapshot/prepare timestamp from overwriting a key that was already committed at a newer timestamp.
3. **In a real distributed SQL database, why must `prepareTransaction` and `commitTransaction` state for each key be replicated via Raft/Paxos rather than kept only in memory?**
   - If the node holding `activeIntents` crashes before committing or aborting, consensus replication ensures surviving replicas know the intent/decision and can finish or roll back safely without hanging locks.
