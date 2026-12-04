---
title: "Q25: Design a Distributed Cache / Key-Value Store (Redis / DynamoDB)"
order: 1325
subsection: "HLD Examples - Infrastructure and Platform Services"
tags: [hld, system-design, example, q25]
---

# Q25: Design a Distributed Cache / Key-Value Store (Redis / DynamoDB) — Comprehensive SDE2 HLD Interview Guide

## 1. Problem Overview & Interview Positioning
A distributed cache / key-value store provides low-latency (`sub-millisecond` to `few ms`) `get(key)`, `put(key, value)`, and `delete(key)` operations horizontally across many nodes—handling node failures, rebalancing when nodes join/leave, hot keys, and durability/eviction trade-offs.

In Tier-1 interviews (Amazon, Google, Meta, Stripe), Q25 is foundational: it tests **consistent hashing (with virtual nodes) for key partitioning & minimal key movement on scale-out**, **replication & quorum consistency (`R + W > N`, read repair / anti-entropy / sloppy quorum)**, **cache eviction policies (LRU / LFU / TTL) & cache stampede/thundering-herd protection**, and **memory/persistence trade-offs**.

---

## 2. Clarifying Questions to Ask First
Before choosing consistency and eviction mechanics, clarify storage and access guarantees:
1. **Ephemeral Cache vs. Durable KV Store:** Is this primarily a fast in-memory cache with eviction/TTL (Redis/Memcached style) or a durable/replicated key-value store (Dynamo/DynamoDB style) with WAL/SSTables/quorum reads & writes?
2. **Consistency & Availability:** Do we want **tunable quorum (`W + R > N`)** for strong-ish read-after-write consistency, or **high availability / eventual consistency** during network partitions (CAP / PACELC)?
3. **Access Patterns & Hot Keys:** What are key/value sizes, read/write ratio, and can single hot keys receive disproportionate traffic?
4. **Scale & Latency:** Target cluster throughput (e.g., `500k+` ops/sec), p99 latency, and node count?

---

## 3. Capacity Estimation & Back-of-the-Envelope Math
Suppose a distributed KV/cache cluster serves `500,000` ops/sec (`80%` reads = `400k` reads/sec, `20%` writes = `100k` writes/sec) across `20` nodes (`~25,000` ops/sec/node average; `~50,000` ops/sec/node peak):
- **Consistent Hashing & Virtual Nodes:** With `20` physical nodes and `150` virtual nodes (vnodes) per physical node (`3,000` vnodes around a `2^32` or `2^64` hash ring), adding or removing `1` node (`5%` capacity change) reassigns only `~1/21` (`~4.8%`) of keys rather than rehashing the entire keyspace—and vnodes smooth load distribution across heterogeneous nodes.
- **Quorum Math (`N = 3` replicas):** With replication factor `N = 3`, setting `W = 2` and `R = 2` satisfies `R + W > N` (`2 + 2 = 4 > 3`), ensuring read and write quorums overlap by at least `1` replica (assuming non-overlapping failure sets).

---

## 4. API Design & Data Model

### Core Key-Value / Cache APIs
- **Get Key:** `GET /v1/kv/{key}` (or binary/gRPC `Get(key)`) $\rightarrow$ `200 OK` (`{"key": "...", "value": "...", "version_or_ts": 42}`) or `404 Not Found`.
- **Put Key:** `PUT /v1/kv/{key}` (`{"value": "...", "ttl_sec": 3600, "version": ...}`) $\rightarrow$ `200 OK`.
- **Delete Key:** `DELETE /v1/kv/{key}` (writes a **tombstone** with timestamp/version in replicated KV stores so deletes propagate across replicas and don't resurrect stale data!).

### Core Data & Metadata Models
- **Hash Ring & vnode Map:** Maps `hash(key)` $\rightarrow$ preference list of `N` replica nodes `[primary, replica_2, replica_3]`.
- **Value Entry:** `key`, `value_bytes`, `version / vector_clock / timestamp`, `expires_at_ms`, `is_tombstone`.

---

## 5. High-Level Architecture & Real-World Engineering Examples

```text
[Client] ---> [Coordinator / Smart Client (Ring-Aware)]
                 |-- (1) Hash(key) -> locate N replica nodes on Consistent Hash Ring
                 |-- (2) Parallel Read/Write to R/W replicas (or route to partition leader)
                 |-- (3) Eviction (LRU/LFU + TTL) in memory / WAL + compaction on disk
                 +-- (4) Read Repair / Hinted Handoff / Anti-Entropy Sync
```

### Real-World Examples & Industry Patterns
- **Consistent Hashing with Virtual Nodes (Dynamo / Cassandra / Ketama):** Eliminates massive key reshuffling when nodes join/leave and spreads keys evenly across nodes even when a node fails or is added.
- **Tombstones in Replicated KV Stores:** If a replica is temporarily down when `DELETE key` happens, deleting the key immediately from other replicas could let the stale replica resurrect the old value upon recovery—so stores write a **tombstone** marker with a higher timestamp/version and purge it only after a safe grace/GC window.

---

## 6. How to Answer Theoretically in an Interview (Model Script)
1. **Partition & Replicate via Consistent Hashing:** *"I'll partition keys across nodes using consistent hashing with virtual nodes for balanced load and minimal key movement during scaling, and replicate each key across `N = 3` nodes."*
2. **Tune Consistency & Repair Replicas:** *"For a KV store, I'll use quorum reads/writes (`R + W > N`) with read repair and anti-entropy sync so replicas converge; for a pure cache, I'll prioritize sub-ms speed with TTL and LRU/LFU eviction."*
3. **Protect Against Hot Keys & Stampedes:** *"I'll mitigate hot keys with read replicas/local caching/key-splitting and prevent cache stampedes on popular expiring keys using single-flight / request coalescing or probabilistic early refresh."*

---

## 7. Deep-Dive Follow-Up Topics & Detailed Explanations

### Follow-Up 1: How do consistent hashing and virtual nodes work, and why are vnodes needed?
Keys and nodes are mapped onto a circular hash ring (`0` to `2^32 - 1` or `2^64 - 1`). A key belongs to the first node clockwise on the ring (and the next `N - 1` distinct physical nodes for replication). Without virtual nodes, placing only `1` point per physical node can create uneven ring arcs or leave a heavy load on a single neighbor when a node drops; **virtual nodes** give each physical node many points around the ring so load is balanced evenly and redistributed smoothly when nodes join or leave.

### Follow-Up 2: How do you prevent a "cache stampede" (thundering herd) when a popular key expires?
When a hot key with `10,000` QPS expires at the exact same millisecond, thousands of concurrent requests miss the cache and hit the database together. Mitigations:
- **Single-Flight / Request Coalescing:** Per key, allow only **one** in-flight backend fetch at a time while concurrent waiters share the result.
- **Lock / Lease or Early Refresh (XFetch / jitter):** Give one caller a short recompute lease or refresh slightly before hard TTL expiration with randomized jitter so all clients don't stampede simultaneously.

### Follow-Up 3: Why do distributed KV stores use tombstones instead of immediately deleting a key from available replicas?
If Node C is offline during a `DELETE`, Node A and Node B may drop the key; when Node C comes back online with the old value and participates in read repair or anti-entropy, an un-tombstoned delete could allow the old value to reappear. A **tombstone** records that the deletion happened at a specific timestamp/version so newer deletes win over older values.

<!-- HLD_CODE_TAB -->

# Q25: C++17 LLD Implementation & Interview Follow-Ups — Distributed Cache / KV Store

## 1. LLD Design Overview
This C++17 implementation models a core **Consistent Hash Ring with Virtual Nodes, Per-Node LRU Cache with TTL & Quorum (`R`/`W`) Replicated KV Store** with:
- **Consistent Hash Ring (`ConsistentHashRing`)** using virtual nodes (`vnodesPerNode`) and `std::map::lower_bound` for `O(log V)` node lookup and distinct replica selection.
- **Per-Node Bounded LRU Store (`LruKvNode`)** supporting `put` (with TTL), `get` (with TTL expiry check + LRU promotion), and **tombstone deletes**.
- **Quorum Write & Read Coordinator (`QuorumKvCluster`)** writing to `W` replicas and reading from `R` replicas, resolving latest version by timestamp.

---

## 2. Complete C++17 Code (`distributed_cache_kv_lld.cpp`)

```cpp
#include <algorithm>
#include <cstdint>
#include <iostream>
#include <list>
#include <map>
#include <mutex>
#include <optional>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

using namespace std;

static uint64_t hashKey64(const string& key) {
    uint64_t h = 14695981039346656037ULL;
    for (unsigned char c : key) {
        h ^= static_cast<uint64_t>(c);
        h *= 1099511628211ULL;
    }
    return h;
}

class ConsistentHashRing {
private:
    int vnodesPerNode;
    map<uint64_t, string> ring; // ringPos -> nodeId

public:
    explicit ConsistentHashRing(int vnodes = 64) : vnodesPerNode(max(1, vnodes)) {}

    void addNode(const string& nodeId) {
        for (int v = 0; v < vnodesPerNode; ++v) {
            uint64_t pos = hashKey64(nodeId + "#vn" + to_string(v));
            ring[pos] = nodeId;
        }
    }

    void removeNode(const string& nodeId) {
        for (int v = 0; v < vnodesPerNode; ++v) {
            uint64_t pos = hashKey64(nodeId + "#vn" + to_string(v));
            ring.erase(pos);
        }
    }

    // Returns up to n distinct physical nodes clockwise from hash(key)
    vector<string> getReplicas(const string& key, size_t n) const {
        vector<string> result;
        if (ring.empty() || n == 0) return result;

        uint64_t h = hashKey64(key);
        auto it = ring.lower_bound(h);
        if (it == ring.end()) it = ring.begin();

        unordered_set<string> seen;
        size_t visited = 0;
        while (result.size() < n && visited < ring.size()) {
            if (seen.insert(it->second).second) {
                result.push_back(it->second);
            }
            ++it;
            if (it == ring.end()) it = ring.begin();
            ++visited;
        }
        return result;
    }
};

struct KvEntry {
    string value;
    uint64_t version;
    long long expiresAtSec; // 0 = no expiry
    bool tombstone = false;
};

class LruKvNode {
private:
    size_t capacity;
    list<string> lruList; // front = most recently used, back = least recently used
    unordered_map<string, pair<KvEntry, list<string>::iterator>> store;

    bool isExpired(const KvEntry& e, long long nowSec) const {
        return e.expiresAtSec > 0 && nowSec >= e.expiresAtSec;
    }

public:
    explicit LruKvNode(size_t cap = 100) : capacity(max<size_t>(1, cap)) {}

    void put(const string& key, const string& value, uint64_t version,
             long long nowSec, long long ttlSec = 0, bool isTombstone = false) {
        long long exp = (ttlSec > 0) ? (nowSec + ttlSec) : 0;
        KvEntry entry{value, version, exp, isTombstone};

        auto it = store.find(key);
        if (it != store.end()) {
            if (entry.version < it->second.first.version) return; // Ignore stale version
            it->second.first = entry;
            lruList.splice(lruList.begin(), lruList, it->second.second);
            return;
        }

        while (store.size() >= capacity) {
            const string& evictKey = lruList.back();
            store.erase(evictKey);
            lruList.pop_back();
        }

        lruList.push_front(key);
        store[key] = {entry, lruList.begin()};
    }

    optional<KvEntry> get(const string& key, long long nowSec) {
        auto it = store.find(key);
        if (it == store.end()) return nullopt;
        if (isExpired(it->second.first, nowSec)) {
            lruList.erase(it->second.second);
            store.erase(it);
            return nullopt;
        }
        lruList.splice(lruList.begin(), lruList, it->second.second);
        return it->second.first;
    }
};

class QuorumKvCluster {
private:
    mutable mutex mtx;
    size_t nReplicas;
    size_t wQuorum;
    size_t rQuorum;
    uint64_t verSeq = 0;
    ConsistentHashRing ring;
    unordered_map<string, LruKvNode> nodes;

public:
    QuorumKvCluster(size_t n, size_t w, size_t r, size_t nodeCacheCap = 100, int vnodes = 64)
        : nReplicas(n), wQuorum(w), rQuorum(r), ring(vnodes) {}

    void addNode(const string& nodeId, size_t cacheCap = 100) {
        lock_guard<mutex> lk(mtx);
        nodes.emplace(nodeId, LruKvNode(cacheCap));
        ring.addNode(nodeId);
    }

    bool put(const string& key, const string& value, long long nowSec, long long ttlSec = 0) {
        lock_guard<mutex> lk(mtx);
        auto replicas = ring.getReplicas(key, nReplicas);
        if (replicas.size() < wQuorum) return false;

        uint64_t ver = ++verSeq;
        size_t acks = 0;
        for (const auto& nid : replicas) {
            auto nIt = nodes.find(nid);
            if (nIt != nodes.end()) {
                nIt->second.put(key, value, ver, nowSec, ttlSec, false);
                ++acks;
            }
        }
        return acks >= wQuorum;
    }

    bool removeKey(const string& key, long long nowSec) {
        lock_guard<mutex> lk(mtx);
        auto replicas = ring.getReplicas(key, nReplicas);
        if (replicas.size() < wQuorum) return false;

        uint64_t ver = ++verSeq;
        size_t acks = 0;
        for (const auto& nid : replicas) {
            auto nIt = nodes.find(nid);
            if (nIt != nodes.end()) {
                nIt->second.put(key, "", ver, nowSec, 0, /*isTombstone=*/true);
                ++acks;
            }
        }
        return acks >= wQuorum;
    }

    optional<string> get(const string& key, long long nowSec) {
        lock_guard<mutex> lk(mtx);
        auto replicas = ring.getReplicas(key, nReplicas);
        size_t responses = 0;
        optional<KvEntry> latest;

        for (const auto& nid : replicas) {
            auto nIt = nodes.find(nid);
            if (nIt == nodes.end()) continue;
            ++responses;
            auto entryOpt = nIt->second.get(key, nowSec);
            if (entryOpt.has_value()) {
                if (!latest.has_value() || entryOpt->version > latest->version) {
                    latest = *entryOpt;
                }
            }
            if (responses >= rQuorum) break;
        }

        if (responses < rQuorum || !latest.has_value() || latest->tombstone) {
            return nullopt;
        }
        return latest->value;
    }
};

int main() {
    // N=3 replicas, W=2 write quorum, R=2 read quorum (2 + 2 > 3)
    QuorumKvCluster cluster(/*n=*/3, /*w=*/2, /*r=*/2, /*nodeCacheCap=*/50, /*vnodes=*/32);
    cluster.addNode("node_a", 50);
    cluster.addNode("node_b", 50);
    cluster.addNode("node_c", 50);
    cluster.addNode("node_d", 50);

    cluster.put("session:u_42", "active_jwt_payload", /*nowSec=*/1000, /*ttlSec=*/60);
    auto v1 = cluster.get("session:u_42", 1010);
    cout << "At t=1010 -> " << v1.value_or("<MISSING>") << "\n";

    // After 60s TTL (at t=1060), key expires
    auto vExpired = cluster.get("session:u_42", 1060);
    cout << "At t=1060 after TTL -> " << vExpired.value_or("<EXPIRED>") << "\n";

    // Put permanent key and delete via tombstone
    cluster.put("cfg:feature_x", "enabled", 1100, 0);
    cluster.removeKey("cfg:feature_x", 1105);
    auto vDel = cluster.get("cfg:feature_x", 1106);
    cout << "After tombstone delete -> " << vDel.value_or("<DELETED>") << "\n";
    return 0;
}
```

---

## 3. Compile & Run
```bash
g++ -std=c++17 -pthread distributed_cache_kv_lld.cpp -o distributed_cache_kv_lld
./distributed_cache_kv_lld
```

---

## 4. Code Walkthrough & Follow-Up Questions

### Code Walkthrough
- **Distinct Replica Selection (`ConsistentHashRing::getReplicas`):** Walks clockwise around the `std::map` ring and uses `unordered_set<string> seen` so `n` replicas map to `n` distinct physical nodes even with multiple virtual nodes.
- **Tombstone & Version Resolution (`QuorumKvCluster::get`):** Picks the entry with the highest `version` across `rQuorum` replicas and returns `nullopt` if the newest version is a `tombstone`.

### Implementation-Focused Follow-Ups
1. **In `LruKvNode::put`, why ignore incoming writes when `entry.version < it->second.first.version`?**
   - Prevents a delayed/reordered write or replica sync with an older version from overwriting a newer value already stored on that node.
2. **Why is `std::list::splice` ideal for `LruKvNode` LRU promotion?**
   - Moving an already-present node to the front of `lruList` takes **`O(1)`** time without allocating/deallocating list nodes or invalidating the stored `list<string>::iterator`.
3. **In a real distributed system, how do you perform "read repair" when `rQuorum` replicas return different versions of `key`?**
   - After selecting the latest `KvEntry` across the read quorum, asynchronously push that latest `KvEntry` back to any replica in the quorum that had an older version or missing entry.
