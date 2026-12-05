---
title: "CAP Theorem & PACELC"
order: 1105
subsection: "HLD Concepts - Core System Design Concepts"
tags: [hld, system-design, topic-05]
---

# CAP Theorem & PACELC — Complete SDE2 Interview Guide

In SDE2 interviews, saying "we chose AP over CP" is never enough on its own. Interviewers test whether you understand *what actually happens during a network partition*, why partitions cannot be sacrificed, how real databases (PostgreSQL, Cassandra, DynamoDB, Spanner) tune consistency vs. latency/availability, and how **PACELC** extends CAP to normal non-partitioned operation.

You should be able to explain:
- What Consistency (Linearizability), Availability, and Partition Tolerance mean in CAP
- Why Partition Tolerance (P) is mandatory in distributed systems (so the real choice is CP vs. AP during a partition)
- How **PACELC** extends CAP to explain latency vs. consistency tradeoffs when *no* partition exists
- Quorum math ($R + W > N$ vs. $R + W \le N$) and tunable consistency
- Conflict resolution in AP systems (Last-Write-Wins, Vector Clocks, CRDTs)
- Follow-up questions an interviewer might ask

---

## 1. The Three Guarantees of CAP

Eric Brewer's CAP Theorem states that in a distributed shared-data system, when a **network partition** occurs, you must choose between **Consistency** and **Availability**:

1. **Consistency (C — Linearizability):** Every read receives the most recent committed write or an error. All nodes behave as if there were a single up-to-date copy of the data.
2. **Availability (A):** Every request received by a non-failing node must result in a non-error response—without guaranteeing that it contains the most recent write.
3. **Partition Tolerance (P):** The system continues to operate despite arbitrary packet drops, delays, or network splits between nodes.

### Why You Cannot "Choose CA" in a Distributed System
Networks are inherently unreliable—switches fail, fiber gets cut, GC pauses freeze nodes. Because **partitions (P) will inevitably occur**, a distributed system cannot guarantee both C and A simultaneously during a split:

```text
          Network Partition (Link Severed)
      Node 1 (Leader)     X     Node 2 (Follower)
     Receives Write: X=2         Receives Read: X=?

  Option CP (Consistency):
    Node 2 refuses the read (returns Error / Timeout) because it cannot
    verify whether Node 1 received newer writes. -> Sacrifices Availability.

  Option AP (Availability):
    Node 2 responds immediately with its local value X=1 (stale).
    -> Sacrifices Consistency.
```

---

## 2. PACELC: The Real-World Extension to CAP

CAP only describes behavior *during a network partition*. **PACELC** (Daniel Abadi) captures the full picture:
- **If there is a Partition (P):** choose between **Availability (A)** and **Consistency (C)**.
- **Else (E) — normal operation without partitions:** choose between **Latency (L)** and **Consistency (C)**.

| System | During Partition (P) | Normal Operation (E) | Classification | Why |
| :--- | :--- | :--- | :--- | :--- |
| **PostgreSQL / MySQL (Sync)** | C (rejects writes on minority) | C (waits for replica ACK) | **PC/EC** | Prioritizes strict consistency over latency and partition availability |
| **ZooKeeper / etcd / Spanner** | C (quorum required) | C (linearizable reads/writes) | **PC/EC** | Consensus quorum prevents stale reads/writes |
| **Cassandra / DynamoDB (Default)** | A (accepts writes locally) | L (async replication, low latency) | **PA/EL** | Prioritizes ultra-low latency and write availability; eventual consistency |
| **DynamoDB (Strong Read / Quorum)** | C (majority quorum needed) | C (reads from quorum) | **PC/EC** (tunable) | Tunable per-request consistency |

---

## 3. Tunable Consistency & Quorum Math ($R + W > N$)

In leaderless / Dynamo-style storage systems with $N$ replicas per partition:
- $N$ = Total number of replicas storing the key
- $W$ = Write quorum (number of replicas that must acknowledge a write before success)
- $R$ = Read quorum (number of replicas queried on a read)

### Overlap Guarantee
If **$R + W > N$**, the read set and write set are guaranteed to overlap by at least one replica containing the latest write:

```text
N = 3 Replicas: [Replica 1] [Replica 2] [Replica 3]
Write (W = 2):  [  ACK  ]   [  ACK  ]   [  ...  ]
Read  (R = 2):  [  ...  ]   [ READ  ]   [ READ  ]
                                ^
                     Overlap! Replica 2 has latest version.
```

- **Strong Quorum ($N=3, W=2, R=2$):** $2 + 2 > 3 \implies$ tolerates 1 node failure while reading latest data.
- **Fast Writes / Slow Reads ($N=3, W=1, R=3$):** Ultra-fast writes, expensive reads.
- **Eventual Consistency ($N=3, W=1, R=1$):** $1 + 1 \le 3 \implies$ lowest latency and highest availability, but reads may observe stale data until async anti-entropy / read-repair catches up.

---

## 4. Resolving Conflicts in AP Systems

When an AP system allows concurrent writes on both sides of a partition, conflicting versions arise and must be reconciled:
1. **Last-Write-Wins (LWW):** Attach a timestamp to each write and keep the highest timestamp. *Risk:* Clock skew (NTP drift) can silently overwrite a newer write with an older one.
2. **Vector Clocks / Version Vectors:** Track causal history per replica (`[NodeA: 2, NodeB: 1]`) to detect concurrent conflicting siblings and surface them to the application (e.g., merging two shopping carts).
3. **CRDTs (Conflict-Free Replicated Data Types):** Mathematically commutative/associative data structures (e.g., Grow-Only Counters, OR-Sets) whose replicas converge deterministically without coordination.

---

## 5. SDE2 Interview Follow-Up Questions & Answers

**Q1. Which real-world features require CP vs. AP?**
- **Require CP:** Bank account balances, ticket/seat booking, inventory deduction, distributed locks, user password resets.
- **Prefer AP:** Social media feeds, product catalog views, shopping cart additions (merged via CRDT/siblings), view/like counters, telemetry ingestion.

**Q2. Does $R + W > N$ guarantee strict linearizability in every edge case?**
No! If a write fails partway through (e.g., succeeds on 1 of $W=2$ replicas and returns an error to the client without rolling back), a subsequent read might still observe the partially written value ("sloppy quorum" / unrolled-back write). True linearizability requires consensus (Raft/Paxos) or read-repair + monotonic version checks.

**Q3. What is a "sloppy quorum" and "hinted handoff"?**
In Dynamo-style AP databases, if a designated replica for a key is unreachable during a partition, a healthy temporary node accepts the write and stores a **hint** (`Hinted Handoff`). Once the partition heals, the temporary node replays the hinted write back to the true owner.

**Q4. How does eventual consistency differ from causal consistency?**
- **Eventual consistency:** Guarantees only that if no new writes occur, all replicas eventually converge to the same value—even if operations appear out of order temporarily (e.g., seeing a reply before the original comment).
- **Causal consistency:** Guarantees that causally related operations (e.g., posting a comment and then replying to it) are seen by every node in the exact causal order, while independent concurrent writes may be seen in different orders.

**Q5. Why are wall-clock timestamps dangerous for conflict resolution (Last-Write-Wins)?**
Physical clocks across servers drift due to NTP adjustments or virtualization pauses. If Server A's clock is 50 ms ahead of Server B's, a write on Server A can overwrite a write made 20 ms later on Server B. Use **Hybrid Logical Clocks (HLC)** or **Vector Clocks** when causality matters.

**Q6. What is Read Repair vs. Anti-Entropy (Merkle Trees)?**
- **Read Repair:** During a quorum read ($R \ge 2$), if one replica returns a stale version, the coordinator asynchronously pushes the newer version to the stale replica.
- **Anti-Entropy:** Background synchronization between replicas using **Merkle Trees** (hash trees of key ranges) to efficiently identify and repair divergent data ranges without transferring the entire dataset.

**Q7. Can a single database offer both CP and AP behaviors?**
Yes. Databases like **Cassandra**, **DynamoDB**, and **Cosmos DB** let you choose consistency per query (e.g., `LOCAL_QUORUM` for critical reads vs. `LOCAL_ONE` for fast low-latency reads).

**Q8. How does Google Spanner achieve external consistency (strong CP) across global data centers?**
Spanner combines Paxos groups per shard with **TrueTime** (GPS + atomic clocks with bounded clock uncertainty $\epsilon < 7\text{ ms}$), waiting out the uncertainty window (`commit wait`) before releasing locks so timestamps reflect true real-time order.

---

## 6. Quick Revision Sheet

| Concept | One-Line Summary |
| :--- | :--- |
| **CAP Theorem** | During a network partition (P), choose Consistency (C) or Availability (A) |
| **PACELC** | If Partition: A vs. C; Else (normal): Latency (L) vs. Consistency (C) |
| **Quorum Condition** | $R + W > N$ ensures read and write replica sets overlap |
| **Vector Clocks** | Tracks causal version history across replicas to detect concurrent writes |
| **CRDTs** | Data structures that merge concurrent updates deterministically without conflicts |
| **Read Repair / Merkle Trees** | Syncs stale replicas lazily on reads and proactively in background |

<!-- HLD_SUPPLEMENTAL_GUIDES_START -->

## Supplemental Deep Dives

## Supplemental Guide 56 — Strong vs. Eventual Consistency

* **Category:** System Design Tradeoffs
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Linearizability, Eventual Convergence, Quorum / Consensus / Replication Lag, Read-Your-Own-Writes

---

### [Topic 56] 1. Detailed Explanation

* **Strong Consistency (often discussed alongside Linearizability):** Once a write completes, **all subsequent reads** (from any client/replica) reflect that write or a newer one—the system behaves as if there is a single up-to-date copy of the data at a point in time.
* **Eventual Consistency:** If no new updates are made to a given item, **all replicas will eventually converge** to the same value, though an immediate read from another replica might temporarily return stale data (`lag` window).

---

### [Topic 56] 2. Example with Walkthrough

#### Scenario: Bank Balance / Ticket Seat vs. Social Post Like Counter
* **Bank Account / Concert Seat Reservation (Strong Consistency):** Two users cannot both buy the **last seat (`seat_12`)** or withdraw the **last `$100`**—requires atomic conditional updates / consensus / primary lock so concurrent buyers see up-to-date availability.
* **Video View / Like Counter (Eventual Consistency):** Showing `12,410` likes instead of `12,415` for a couple of seconds while async counters aggregate is harmless and allows high-throughput, low-latency writes without global lock contention.

---

### [Topic 56] Interview Patterns & When to Apply
* **Classify Data by Consistency Tolerance:** Explicitly split entities in your design into **strongly consistent** (money, balances, inventory/seat locks, auth/permissions, unique IDs/usernames) vs. **eventually consistent** (feeds, analytics, view/like counts, search indexing, recommendations).

---

### [Topic 56] Tradeoffs
| Dimension | Strong Consistency | Eventual Consistency |
| :--- | :--- | :--- |
| **Correctness for Invariants** | Prevents double-spends, overselling & stale critical reads | Temporarily stale reads possible; concurrent writes may need conflict resolution |
| **Latency & Availability** | Higher coordination/quorum/lock latency; minority/partitioned writes may fail | Lower latency & higher availability during partitions/replica lag |
| **Throughput Under Contention** | Can contend on hot keys/locks or cross-region RTTs | High write/read throughput & smooth scaling across replicas |

---

### [Topic 56] Interview Follow-Ups & Q&A
1. **Q: How can you give a user *read-your-own-writes* consistency even when your system uses asynchronous replication/eventual consistency?**
   * **A:** Route a user's reads to the primary/leader (or a replica caught up past the user's latest write timestamp/LSN), or return the newly written state directly from the write response / short-lived client/session watermark.

<!-- HLD_SUPPLEMENTAL_GUIDES_END -->

<!-- HLD_CODE_TAB -->

# C++ Tunable Quorum Key-Value Store & Vector Clock Simulator — SDE2 LLD Implementation

We'll implement an in-memory **Distributed Quorum Key-Value Store** in C++17 demonstrating:
1. $N$ replicas with simulated **network partition isolation** (`setPartitioned(replicaIdx, bool)`)
2. **Tunable Read ($R$) and Write ($W$) Quorums** (`put(key, val, W)` and `get(key, R)`)
3. **Vector Clocks** to detect causal dominance vs. concurrent write conflicts during partitions
4. **Automatic Read Repair** to heal stale replicas once partitions recover

---

## 1. Design

```text
QuorumKVCluster (N Replicas)
 ├── Replica[0..N-1]: local KV store + reachable flag (simulates network partition)
 ├── VectorClock: map<nodeId, uint64_t> (AFTER | BEFORE | CONCURRENT)
 ├── put(key, val, W):
 │     └── Writes to reachable replicas; succeeds iff acks >= W
 └── get(key, R):
       └── Reads from reachable replicas; fails if responses < R;
           returns latest value (or conflicting siblings) + performs Read Repair
```

---

## 2. Complete C++17 Code (`quorum_kv_store.cpp`)

```cpp
#include <algorithm>
#include <cstdint>
#include <iostream>
#include <map>
#include <optional>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

// ============================================================
// 1. Vector Clock for Causal Ordering & Conflict Detection
// ============================================================

enum class ClockRelation {
    EQUAL,
    BEFORE,     // this happened-before other
    AFTER,      // this happened-after other
    CONCURRENT  // network partition conflict!
};

class VectorClock {
private:
    map<string, uint64_t> versions;

public:
    void increment(const string& nodeId) {
        versions[nodeId]++;
    }

    void merge(const VectorClock& other) {
        for (const auto& [node, ver] : other.versions) {
            versions[node] = max(versions[node], ver);
        }
    }

    ClockRelation compare(const VectorClock& other) const {
        bool hasGreater = false;
        bool hasSmaller = false;

        map<string, uint64_t> mergedKeys = versions;
        for (const auto& [k, _] : other.versions) {
            mergedKeys.emplace(k, 0ULL);
        }

        for (const auto& [node, _] : mergedKeys) {
            uint64_t a = versions.count(node) ? versions.at(node) : 0;
            uint64_t b = other.versions.count(node) ? other.versions.at(node) : 0;
            if (a > b) hasGreater = true;
            if (a < b) hasSmaller = true;
        }

        if (!hasGreater && !hasSmaller) return ClockRelation::EQUAL;
        if (hasGreater && !hasSmaller) return ClockRelation::AFTER;
        if (!hasGreater && hasSmaller) return ClockRelation::BEFORE;
        return ClockRelation::CONCURRENT;
    }

    string toString() const {
        string out = "{";
        bool first = true;
        for (const auto& [k, v] : versions) {
            if (!first) out += ", ";
            out += k + ":" + to_string(v);
            first = false;
        }
        return out + "}";
    }
};

struct VersionedValue {
    string value;
    VectorClock clock;
};

// ============================================================
// 2. Replica Node & Quorum Cluster
// ============================================================

struct ReplicaNode {
    string id;
    bool reachable = true;
    unordered_map<string, VersionedValue> store;
};

struct ReadResult {
    bool success;
    vector<VersionedValue> siblings; // >1 item indicates concurrent write conflict
    string error;
};

class QuorumKVCluster {
private:
    vector<ReplicaNode> replicas;

public:
    explicit QuorumKVCluster(size_t nReplicas) {
        if (nReplicas == 0) throw invalid_argument("Need at least 1 replica.");
        for (size_t i = 0; i < nReplicas; ++i) {
            replicas.push_back(ReplicaNode{"R" + to_string(i + 1), true, {}});
        }
    }

    void setReachable(size_t idx, bool reachable) {
        if (idx < replicas.size()) {
            replicas[idx].reachable = reachable;
        }
    }

    bool put(const string& key, const string& value, size_t writeQuorum) {
        if (writeQuorum == 0 || writeQuorum > replicas.size()) return false;

        // Gather existing causal context from reachable replicas
        VectorClock mergedClock;
        string coordinatorId;
        size_t reachableCount = 0;

        for (const auto& r : replicas) {
            if (!r.reachable) continue;
            ++reachableCount;
            if (coordinatorId.empty()) coordinatorId = r.id;
            auto it = r.store.find(key);
            if (it != r.store.end()) {
                mergedClock.merge(it->second.clock);
            }
        }

        if (reachableCount < writeQuorum) {
            cout << "[PUT FAILED] key='" << key << "' reachable=" << reachableCount
                 << " < W=" << writeQuorum << " (CP rejection)\n";
            return false;
        }

        mergedClock.increment(coordinatorId);
        VersionedValue nextVal{value, mergedClock};

        size_t acks = 0;
        for (auto& r : replicas) {
            if (!r.reachable) continue;
            r.store[key] = nextVal;
            ++acks;
        }

        cout << "[PUT OK] key='" << key << "' val='" << value << "' W=" << writeQuorum
             << " clock=" << mergedClock.toString() << "\n";
        return acks >= writeQuorum;
    }

    ReadResult get(const string& key, size_t readQuorum) {
        if (readQuorum == 0 || readQuorum > replicas.size()) {
            return {false, {}, "Invalid R"};
        }

        vector<size_t> responderIndices;
        vector<VersionedValue> observed;

        for (size_t i = 0; i < replicas.size(); ++i) {
            if (!replicas[i].reachable) continue;
            responderIndices.push_back(i);
            auto it = replicas[i].store.find(key);
            if (it != replicas[i].store.end()) {
                observed.push_back(it->second);
            }
        }

        if (responderIndices.size() < readQuorum) {
            return {false, {}, "Insufficient reachable replicas for R=" + to_string(readQuorum)};
        }

        // Filter out causally dominated (stale) versions
        vector<VersionedValue> frontier;
        for (size_t i = 0; i < observed.size(); ++i) {
            bool dominated = false;
            for (size_t j = 0; j < observed.size(); ++j) {
                if (i == j) continue;
                ClockRelation rel = observed[i].clock.compare(observed[j].clock);
                if (rel == ClockRelation::BEFORE ||
                    (rel == ClockRelation::EQUAL && i > j)) {
                    dominated = true;
                    break;
                }
            }
            if (!dominated) {
                frontier.push_back(observed[i]);
            }
        }

        // Read Repair: if single authoritative latest version exists, heal stale reachable replicas
        if (frontier.size() == 1) {
            for (size_t idx : responderIndices) {
                auto it = replicas[idx].store.find(key);
                if (it == replicas[idx].store.end() ||
                    it->second.clock.compare(frontier[0].clock) == ClockRelation::BEFORE) {
                    replicas[idx].store[key] = frontier[0];
                    cout << "  [ReadRepair] Updated stale replica " << replicas[idx].id
                         << " for key='" << key << "'\n";
                }
            }
        }

        return {true, frontier, ""};
    }
};

int main() {
    QuorumKVCluster cluster(3); // N = 3 (R1, R2, R3)

    // 1. Strong Quorum (W=2, R=2 -> R + W > N)
    cluster.put("cart:u1", "[book]", 2);

    // 2. Partition R3 off the network
    cluster.setReachable(2, false);
    // W=2 still succeeds using R1 and R2!
    cluster.put("cart:u1", "[book, laptop]", 2);

    // 3. Heal R3; read with R=3 detects R3 is stale and performs Read Repair
    cluster.setReachable(2, true);
    auto res = cluster.get("cart:u1", 3);
    if (res.success && res.siblings.size() == 1) {
        cout << "[GET OK] Resolved value: " << res.siblings[0].value
             << " clock=" << res.siblings[0].clock.toString() << "\n";
    }

    // 4. Simulate AP mode (W=1) during partition creating concurrent conflicting writes
    cluster.setReachable(1, false);
    cluster.setReachable(2, false);
    cluster.put("cart:u1", "[book, laptop, mouse]", 1); // Only R1 sees this

    cluster.setReachable(0, false);
    cluster.setReachable(2, true);
    cluster.put("cart:u1", "[book, laptop, keyboard]", 1); // Only R3 sees this

    // Heal all replicas and read with R=3 -> Vector clock surfaces BOTH concurrent siblings!
    cluster.setReachable(0, true);
    cluster.setReachable(1, true);
    auto conflictRes = cluster.get("cart:u1", 3);
    cout << "\n[GET Conflict Check] Siblings returned: " << conflictRes.siblings.size() << "\n";
    for (const auto& s : conflictRes.siblings) {
        cout << "  Sibling: " << s.value << " at " << s.clock.toString() << "\n";
    }
    return 0;
}
```

---

## 3. Compile and Run

```bash
g++ -std=c++17 quorum_kv_store.cpp -o quorum_kv_store
./quorum_kv_store
```

---

## 4. Key C++ & SDE2 Walkthrough

- **Strict Quorum ($R + W > N$) vs. AP Mode ($W = 1$):** Demonstrates how $W=2, R=2$ on $N=3$ preserves strong consistency across a single-node partition, whereas $W=1$ accepts divergent writes on isolated partitions.
- **Causal Conflict Detection (`ClockRelation::CONCURRENT`):** When neither vector clock dominates the other, `get()` preserves both siblings so the application layer can merge them (e.g., union of shopping cart items) rather than silently losing data.
