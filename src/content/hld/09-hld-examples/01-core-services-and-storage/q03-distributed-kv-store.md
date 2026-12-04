---
title: "Q3: Design a Distributed Key-Value Store"
order: 1303
subsection: "HLD Examples - Core Services and Storage"
tags: [hld, system-design, example, q03]
---

# Q3: Design a Distributed Key-Value Store — Comprehensive SDE2 HLD Interview Guide

## 1. Problem Overview & Interview Positioning
A distributed key-value store provides `get(key)` and `put(key, value)` (and often `delete(key)` / batch or range ops) across hundreds or thousands of commodity machines with petabyte-scale capacity, high availability, fault tolerance, and tunable consistency.

In Tier-1 interviews (Meta, Amazon, Google, etc.), Q3 is a foundational distributed systems benchmark: it tests **consistent hashing with virtual nodes, replication & quorum math ($R + W > N$), conflict resolution (Vector Clocks / LWW), Gossip failure detection, LSM-tree storage (MemTable + WAL + SSTables + Compaction), and anti-entropy / read repair**.

---

## 2. Clarifying Questions to Ask First
Before designing the ring and storage engine, clarify workload and system constraints:
1. **Consistency vs. Availability Stance:** Is the primary focus **Dynamo-style high availability & tunable quorum consistency (AP/tunable)** or **strict linearizability / multi-region external consistency (CP/Spanner-like)**?
2. **Data Size & Access Pattern:** What are typical and max key/value sizes (e.g., `< 1 KB` vs. `100 KB–1 MB` blobs), and is the workload point lookups, range scans, or heavy writes?
3. **Replication & Multi-DC:** What is the replication factor `N` (commonly `3`), and do we need multi-AZ and multi-datacenter replication?
4. **Conflict & Delete Semantics:** Are concurrent conflicting updates resolved via Last-Write-Wins (LWW) or surfaced/merged via version vectors/vector clocks, and how are deletes handled (tombstones)?
5. **Latency & Durability Targets:** What are target p99 read/write latencies and crash-recovery durability guarantees (WAL fsync policy)?

---

## 3. Capacity Estimation & Back-of-the-Envelope Math
Suppose a multi-petabyte store handles `100,000` writes/sec and `500,000` reads/sec with `N = 3` replicas:
- **Throughput:**
  - Writes: `100k` ops/sec across, say, `50` storage nodes $\approx 2,000\text{ writes/sec/node}$ (`~6,000` at `3x` peak).
  - Reads: `500k` ops/sec across `50` nodes $\approx 10,000\text{ reads/sec/node}$ (`~30,000` at `3x` peak).
- **Storage Footprint:**
  - Assume `2 KB` average entry size (`key` + `value` + metadata/versioning).
  - Daily logical new data: `100,000 * 86,400 * 2 KB` $\approx 17.28\text{ TB/day}$ (or if `10k` writes/sec at `1 KB`, `~864 GB/day`).
  - With `N = 3` replicas and ~`1.3x` LSM write/space amplification headroom, physical capacity scales into **hundreds of TB to multi-PB** partitioned across shards.
- **Ring & Virtual Nodes:** With `50` physical nodes and `128` virtual nodes (vnodes) per physical node, the hash ring holds `6,400` tokens—keeping key distribution variance tight (`< 5%`) and allowing fast rebalancing when adding/removing a node.

---

## 4. API Design & Data Model

### Core Operations / RPCs
- `put(key: bytes, value: bytes, context?: VectorClock, consistency?: {R, W}) -> {version/context, status}`
- `get(key: bytes, consistency?: {R, W}) -> [{value, context/timestamp}, ...]`
- `delete(key: bytes, context?: VectorClock) -> {status}`

### On-Disk & In-Memory Entry Model
- **Write-Ahead Log (WAL):** Append-only sequential log record `(seq_no, key_len, val_len, key, value, version_meta, crc32)` flushed before acknowledging `put`.
- **MemTable:** In-memory sorted structure (skip list / red-black tree / concurrent map) absorbing recent writes.
- **SSTable (Sorted String Table):** Immutable on-disk sorted key-value blocks + sparse index + **Bloom Filter** (to skip SSTables that definitely don't contain `key` on point reads).
- **Tombstone:** Special deletion marker with timestamp/version so deletes propagate across replicas and survive until compaction past GC grace period.

---

## 5. High-Level Architecture & Real-World Engineering Examples

```text
Clients ---> [Coordinator / Routing Node (Consistent Hash Ring + Gossip)]
                 |
                 +-- Replicates to N=3 Preference List Nodes (Quorum W)
                       |
                       +---> [Local Storage Node]
                               ├── WAL (durable sequential log)
                               ├── MemTable (in-memory sorted buffer)
                               └── L0..Ln SSTables + Bloom Filters + Compaction
```

### Real-World Examples & Foundational Literature
- **Amazon Dynamo Paper ("Dynamo: Amazon's Highly Available Key-Value Store"):** Introduced consistent hashing with virtual nodes, sloppy quorum + hinted handoff, vector clocks, and read repair/anti-entropy for high availability.
- **Apache Cassandra, ScyllaDB & RocksDB:** Combines token-ring partitioning, quorum consistency levels (`ONE`, `QUORUM`, `ALL`), and **LSM-Tree** storage engines (MemTable + SSTables + size-tiered/leveled compaction) to sustain high write throughput.
- **Google Bigtable / LevelDB / RocksDB:** Pioneers LSM-tree SSTables, block caches, and Bloom filters for fast point and range lookups over append-heavy storage.

---

## 6. How to Answer Theoretically in an Interview (Model Script)
1. **Partitioning & Routing:** *"I'll partition keys over a consistent hash ring using virtual nodes so each physical server owns many dispersed token ranges—balancing load across heterogeneous hardware and moving only `1/K` of keys on node join/leave."*
2. **Replication & Quorum:** *"With `N = 3` replicas, setting read quorum `R = 2` and write quorum `W = 2` satisfies `R + W > N`, ensuring overlapping replica sets so a quorum read sees the latest write even if one replica is temporarily down or stale."*
3. **Storage & Conflict Handling:** *"Each node appends writes to a WAL, updates an in-memory MemTable, and flushes immutable SSTables with Bloom filters and background compaction. For concurrent writes, I'll use vector clocks (or LWW with synchronized clocks when conflict-free simplicity is preferred) plus read repair and Merkle-tree anti-entropy."*

---

## 7. Deep-Dive Follow-Up Topics & Detailed Explanations

### Follow-Up 1: How do virtual nodes prevent hot-spots on consistent hash rings?
If each physical server maps to only **1** point on a hash ring, random hash placement can give one node a huge arc (`2x–3x` average load), and adding a node only steals keys from *one* neighbor. Mapping each physical node to **hundreds of virtual nodes (tokens)** spread around the ring:
- Smooths key and request distribution statistically across all nodes.
- Lets stronger machines take more vnodes (`weight * V`).
- Distributes key transfer across *many* peers when a node joins or leaves, speeding up recovery and avoiding a single overloaded donor node.

### Follow-Up 2: How do you resolve concurrent conflicting updates across replicas?
When two clients write to `key` concurrently across a network partition before replication converges:
- **Vector Clocks / Version Vectors:** Track causal history per node/writer (`{(nodeA, 1), (nodeB, 1)}`). If `V1 < V2`, `V2` supersedes `V1` automatically. If neither dominates the other (`concurrent`), the store can return **siblings** for application/client merge or resolve deterministically.
- **Last-Write-Wins (LWW):** Uses a timestamp (wall clock or **Hybrid Logical Clock [HLC]**) to pick the highest timestamp. LWW is simple and has fixed metadata size, *but* naive wall-clock LWW can silently lose concurrent updates if clocks have skew.

### Follow-Up 3: How do you achieve zero-downtime node addition/removal and repair stale replicas?
- **Dynamic Membership & Rebalancing:** Gossip protocol disseminates ring membership and health state; adding/removing a node updates token ownership and streams affected key ranges while keeping remaining ranges serving traffic.
- **Read Repair & Anti-Entropy:** On a quorum read (`R`), if replicas return mismatched versions, the coordinator returns the newest/resolved value to the client and asynchronously pushes the latest version to stale replicas (**read repair**). Background **Merkle tree** exchanges between replicas compare hash subtrees to sync missing keys without shipping entire datasets (**anti-entropy**).

<!-- HLD_CODE_TAB -->

# Q3: C++17 LLD Implementation & Interview Follow-Ups — Distributed Key-Value Store

## 1. LLD Design Overview
This C++17 implementation models a core **Distributed Key-Value Store** coordinator + storage nodes with:
- `ConsistentHashRing`: Maps nodes with virtual nodes (`vnodesPerNode`) onto a `uint64_t` ring and selects the top `N` distinct physical nodes for any key.
- `VectorClock`: Tracks causal versions per replica/writer (`happens-before` vs. `concurrent`).
- `KvStorageNode`: Maintains a WAL log, in-memory KV/MemTable map, and versioned entries (`value`, `VectorClock`, `deleted` tombstone).
- `QuorumKvCluster`: Executes quorum writes (`W`) and quorum reads (`R`) with automatic **read repair** when replicas disagree.

---

## 2. Complete C++17 Code (`distributed_kv_store_lld.cpp`)

```cpp
#include <algorithm>
#include <cstdint>
#include <iostream>
#include <map>
#include <optional>
#include <set>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

static uint64_t fnv1a64(const string& s) {
    uint64_t h = 14695981039346656037ULL;
    for (unsigned char c : s) {
        h ^= static_cast<uint64_t>(c);
        h *= 1099511628211ULL;
    }
    return h;
}

class VectorClock {
public:
    map<string, uint64_t> clocks; // replicaOrClientId -> counter

    void increment(const string& actor) {
        clocks[actor] += 1;
    }

    static VectorClock merge(const VectorClock& a, const VectorClock& b) {
        VectorClock merged = a;
        for (const auto& [k, v] : b.clocks) {
            merged.clocks[k] = max(merged.clocks[k], v);
        }
        return merged;
    }

    // Returns: -1 if a < b (b dominates), +1 if a > b (a dominates), 0 if equal or concurrent
    static int compare(const VectorClock& a, const VectorClock& b) {
        bool aLeB = true;
        bool bLeA = true;
        set<string> allKeys;
        for (const auto& [k, _] : a.clocks) allKeys.insert(k);
        for (const auto& [k, _] : b.clocks) allKeys.insert(k);

        for (const auto& k : allKeys) {
            uint64_t va = a.clocks.count(k) ? a.clocks.at(k) : 0;
            uint64_t vb = b.clocks.count(k) ? b.clocks.at(k) : 0;
            if (va > vb) aLeB = false;
            if (vb > va) bLeA = false;
        }
        if (aLeB && !bLeA) return -1;
        if (bLeA && !aLeB) return 1;
        return 0;
    }
};

struct VersionedValue {
    string value;
    VectorClock vclock;
    bool tombstone = false;
};

class StorageNode {
private:
    string nodeId;
    vector<string> wal; // Write-Ahead Log entries
    unordered_map<string, VersionedValue> kvStore;

public:
    explicit StorageNode(string id) : nodeId(move(id)) {}

    const string& id() const { return nodeId; }

    void applyWrite(const string& key, const VersionedValue& incoming) {
        wal.push_back((incoming.tombstone ? "DEL " : "PUT ") + key + "=" + incoming.value);
        auto it = kvStore.find(key);
        if (it == kvStore.end()) {
            kvStore[key] = incoming;
            return;
        }
        int cmp = VectorClock::compare(it->second.vclock, incoming.vclock);
        if (cmp < 0) {
            // Incoming strictly newer
            kvStore[key] = incoming;
        } else if (cmp == 0 && it->second.vclock.clocks != incoming.vclock.clocks) {
            // Concurrent conflict: merge clock & deterministically break tie or keep value
            VersionedValue resolved = incoming;
            resolved.vclock = VectorClock::merge(it->second.vclock, incoming.vclock);
            if (it->second.value > incoming.value) {
                resolved.value = it->second.value;
                resolved.tombstone = it->second.tombstone;
            }
            kvStore[key] = resolved;
        }
    }

    optional<VersionedValue> readLocal(const string& key) const {
        auto it = kvStore.find(key);
        if (it == kvStore.end()) return nullopt;
        return it->second;
    }

    size_t walSize() const { return wal.size(); }
};

class ConsistentHashRing {
private:
    map<uint64_t, string> ring; // tokenHash -> physicalNodeId
    int vnodesPerNode;

public:
    explicit ConsistentHashRing(int vnodes = 64) : vnodesPerNode(vnodes) {}

    void addNode(const string& nodeId) {
        for (int i = 0; i < vnodesPerNode; ++i) {
            uint64_t h = fnv1a64(nodeId + "#vnode#" + to_string(i));
            ring[h] = nodeId;
        }
    }

    vector<string> getPreferenceList(const string& key, size_t replicationFactor) const {
        vector<string> replicas;
        if (ring.empty()) return replicas;

        uint64_t keyHash = fnv1a64(key);
        auto it = ring.lower_bound(keyHash);
        if (it == ring.end()) it = ring.begin();

        set<string> seenPhysical;
        size_t steps = 0;
        while (seenPhysical.size() < replicationFactor && steps < ring.size()) {
            if (!seenPhysical.count(it->second)) {
                seenPhysical.insert(it->second);
                replicas.push_back(it->second);
            }
            ++it;
            if (it == ring.end()) it = ring.begin();
            ++steps;
        }
        return replicas;
    }
};

class QuorumKvStore {
private:
    ConsistentHashRing ring;
    unordered_map<string, StorageNode> nodes;
    size_t nReplicas;
    size_t writeQuorum;
    size_t readQuorum;

public:
    QuorumKvStore(const vector<string>& nodeIds, size_t n = 3, size_t w = 2, size_t r = 2,
                  int vnodes = 64)
        : ring(vnodes), nReplicas(n), writeQuorum(w), readQuorum(r) {
        for (const auto& id : nodeIds) {
            nodes.emplace(id, StorageNode(id));
            ring.addNode(id);
        }
    }

    // Allows simulating a replica temporarily missing a write
    bool put(const string& key, const string& value, const string& writerActor,
             const set<string>& downNodes = {}) {
        auto pref = ring.getPreferenceList(key, nReplicas);
        size_t acks = 0;

        for (const auto& nodeId : pref) {
            if (downNodes.count(nodeId)) continue;
            auto cur = nodes.at(nodeId).readLocal(key);
            VectorClock nextVc = cur.has_value() ? cur->vclock : VectorClock{};
            nextVc.increment(writerActor);
            nodes.at(nodeId).applyWrite(key, VersionedValue{value, nextVc, false});
            ++acks;
        }
        return acks >= writeQuorum;
    }

    // Quorum read with Read Repair across queried replicas
    optional<string> get(const string& key, const set<string>& downNodes = {}) {
        auto pref = ring.getPreferenceList(key, nReplicas);
        vector<pair<string, VersionedValue>> responses;

        for (const auto& nodeId : pref) {
            if (downNodes.count(nodeId)) continue;
            auto v = nodes.at(nodeId).readLocal(key);
            if (v.has_value()) {
                responses.emplace_back(nodeId, *v);
            }
            if (responses.size() >= readQuorum) break;
        }

        if (responses.size() < readQuorum) {
            return nullopt; // Quorum not met
        }

        // Find latest version among quorum responses
        VersionedValue latest = responses[0].second;
        for (size_t i = 1; i < responses.size(); ++i) {
            int cmp = VectorClock::compare(latest.vclock, responses[i].second.vclock);
            if (cmp < 0) {
                latest = responses[i].second;
            } else if (cmp == 0 && responses[i].second.value > latest.value) {
                latest = responses[i].second;
            }
        }

        // Read Repair: bring any stale replica in the read set up to latest
        for (const auto& [nodeId, ver] : responses) {
            if (VectorClock::compare(ver.vclock, latest.vclock) < 0) {
                nodes.at(nodeId).applyWrite(key, latest);
                cout << "[READ REPAIR] Updated stale replica " << nodeId
                     << " for key='" << key << "'\n";
            }
        }

        if (latest.tombstone) return nullopt;
        return latest.value;
    }
};

int main() {
    QuorumKvStore kv({"node-1", "node-2", "node-3", "node-4"}, /*N=*/3, /*W=*/2, /*R=*/2);

    // 1. Write with node-3 temporarily unreachable; W=2 succeeds on remaining replicas
    kv.put("user:42:cart", "item_A", "client-1", {"node-3"});

    // 2. Quorum read (R=2) retrieves value and triggers read repair if a replica was behind
    auto val = kv.get("user:42:cart");
    cout << "Quorum get('user:42:cart') -> " << val.value_or("NONE") << "\n";
    return 0;
}
```

---

## 3. Compile & Run
```bash
g++ -std=c++17 -pthread distributed_kv_store_lld.cpp -o distributed_kv_store_lld
./distributed_kv_store_lld
```

---

## 4. Code Walkthrough & Follow-Up Questions

### Code Walkthrough
- **`ConsistentHashRing::getPreferenceList`:** Uses `lower_bound(keyHash)` on a sorted `uint64_t` map of virtual nodes and collects `replicationFactor` distinct physical nodes walking clockwise around the ring.
- **`VectorClock::compare` & Read Repair:** Detects causal ordering (`<` / `>`) vs. concurrency (`0`) and repairs behind replicas during quorum reads.

### Implementation-Focused Follow-Ups
1. **Why does `getPreferenceList` track `seenPhysical` instead of taking the first `N` entries in `ring`?**
   - Because virtual nodes from the *same* physical server can sit adjacent on the ring; skipping already-seen physical nodes ensures `N` distinct physical machines hold replicas for fault tolerance.
2. **In a real LSM-tree engine, why can't a `delete(key)` simply erase a key from the MemTable and return?**
   - Older SSTables on disk may still hold an earlier version of `key`! Writing a **tombstone** ensures the deletion is persisted in the WAL/SSTables and wins over older versions until compaction safely drops old data past a grace window.
3. **What happens if `N = 3`, `W = 2`, `R = 2`, and 2 of the 3 replicas for a key are simultaneously down?**
   - Neither `W = 2` nor `R = 2` can be satisfied on the preference list without falling back to a **sloppy quorum / hinted handoff** (which trades strict quorum overlap for availability during outages).
