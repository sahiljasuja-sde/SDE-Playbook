---
title: "Consistent Hashing"
order: 1104
subsection: "HLD Concepts - Core System Design Concepts"
tags: [hld, system-design, topic-04]
---

# Consistent Hashing — Complete SDE2 Interview Guide

Consistent hashing is one of the most frequently tested distributed systems primitives in SDE2 interviews—appearing in distributed caches (Memcached/Redis), partitioned databases (DynamoDB/Cassandra), load balancers, and sharded storage engines.

You should be able to explain:
- Why naive modular hashing (`hash(key) % N`) causes catastrophic cache-miss / migration storms on resize
- How the Consistent Hash Ring (`[0, 2^32 - 1]`) and clockwise server lookup work
- Why Virtual Nodes (vnodes) are essential to prevent non-uniform data distribution and hotspots
- How adding or removing a server only remaps $K / N$ keys on average
- Replication along the ring (`N` distinct physical nodes clockwise)
- Follow-up questions an interviewer might ask

---

## 1. The Problem with Modulo Hashing (`hash(key) % N`)

Suppose you distribute 1,000,000 cached keys across $N = 4$ cache servers using:

$$\text{server} = \text{hash(key)} \bmod N$$

Now Server 4 crashes (or you add Server 5), changing $N$ from `4` to `5`:
- `hash(k) % 4` vs. `hash(k) % 5` produces a different server index for **~80% of all keys**!
- Almost every cache lookup becomes a cache miss simultaneously, hammering the backing database in a **cache stampede**.

---

## 2. How Consistent Hashing Works

Consistent hashing maps both **servers** and **keys** onto the same circular hash space (ring), typically $[0, 2^{32} - 1]$:

```text
                 0 / 2^32
              . - ~ ~ ~ - .
          . '       |       ' .
        /           |           \
      /     (K1)    v             \
     |       *---> [Server A]      |
     |                             |
    [Server C]                 [Server B]
     |              ^              |
      \             |             /
        \          (K2)         /
          .         *         .
              ' - . _ . - '
```

1. **Hash Servers:** Compute `pos = hash(server_id)` and place each server on the ring.
2. **Hash Keys:** Compute `key_pos = hash(key)` on the same ring.
3. **Clockwise Lookup:** Walk clockwise from `key_pos` until hitting the first server node (wrapping around `0` if needed).
4. **Adding/Removing a Node:**
   - When `Server D` is added between `Server A` and `Server B`, *only* keys in the arc `(Server A, Server D]` move from `Server B` to `Server D`.
   - On average, only $\frac{K}{N}$ keys are remapped (where $K$ is total keys and $N$ is total servers).

---

## 3. Virtual Nodes (Vnodes) & Heterogeneity

With only 3 physical servers placed directly on a circle, random hash placement often creates lopsided arcs (e.g., Server A owns 60% of the ring while Server C owns 10%). Furthermore, if Server B crashes, 100% of its traffic lands on its single clockwise neighbor, potentially overloading it.

### Solution: Virtual Nodes
Map each physical server to $V$ virtual points on the ring (e.g., `ServerA#0`, `ServerA#1`, ..., `ServerA#199`):

```text
Ring positions:
[A#0] -- [C#1] -- [B#0] -- [A#1] -- [B#1] -- [C#0]
```

**Benefits of Virtual Nodes:**
1. **Uniform Load Distribution:** With 100–200 vnodes per physical server, standard deviation of key ownership drops below ~5%.
2. **Even Failover Absorption:** When Server B crashes, its keys are spread evenly across *all* surviving servers (`A` and `C`) rather than overwhelming a single neighbor.
3. **Heterogeneous Hardware Support:** A server with $2\times$ RAM/CPU simply gets $2\times$ as many vnodes (e.g., 200 vnodes vs. 100 vnodes).

---

## 4. Data Replication on a Consistent Hash Ring

In storage systems like Cassandra or DynamoDB, each key is replicated across $R$ distinct physical nodes (e.g., `Replication Factor = 3`):
1. Walk clockwise from `hash(key)` to find the primary coordinator node.
2. Continue walking clockwise, skipping any vnodes belonging to physical servers already selected, until $R$ **distinct physical nodes** are chosen.

---

## 5. SDE2 Interview Follow-Up Questions & Answers

**Q1. What data structure do you use to implement a consistent hash ring in C++?**
A sorted balanced binary search tree (`std::map<uint64_t, string> ring`) mapping ring positions to physical node IDs. Lookup uses `ring.lower_bound(keyHash)`, wrapping to `ring.begin()` if `lower_bound` returns `ring.end()`. Lookup complexity is **$O(\log(N \cdot V))$**.

**Q2. Why shouldn't you use standard `std::hash` across multiple processes for consistent hashing?**
`std::hash` is implementation-defined and may be randomized per process (ASLR/seed randomization), meaning two nodes would compute different ring positions for the same key. Always use a deterministic, fast non-cryptographic hash function like **MurmurHash3**, **xxHash**, or **FNV-1a / SHA-256**.

**Q3. What happens if two virtual nodes hash to the exact same ring coordinate?**
A hash collision on a 64-bit ring is extraordinarily rare, but if `ring.count(pos)` is already true during node insertion, salt the vnode string (e.g., `"ServerA#vnode42_retry1"`) until a unique slot is found.

**Q4. Is consistent hashing good for balancing arbitrary stateless HTTP API requests?**
Not necessarily. If one specific key or tenant is extremely hot ("celebrity key"), consistent hashing routes *all* traffic for that key to the exact same server, creating a hotspot. For stateless HTTP requests without local cache affinity, **Round Robin**, **Least Connections**, or **Power of Two Choices** balances CPU load much better.

**Q5. How do you handle a "hot key" on a consistent hash ring?**
- Append a random shard suffix (`key#0` .. `key#9`) on writes and scatter-gather reads for known hot keys.
- Add a local L1 in-memory cache on the routing proxy/app server with a short TTL (e.g., 1–5 seconds).
- Use **Bounded-Load Consistent Hashing** (Google's algorithm): cap each server at $(1 + \epsilon) \times \text{average load}$, spilling excess requests clockwise to the next non-overloaded server.

**Q6. How does adding a node work without losing cache hits during data migration?**
During scale-out, the new node can dual-read from the old owner on a cache miss (or background-stream keys from its clockwise successor) until warmed up.

**Q7. How many virtual nodes should you configure per physical node?**
Typically **100 to 256 vnodes** per physical server. Too few causes uneven load distribution; too many (e.g., 100,000) bloats ring memory and slows topology updates.

**Q8. How does consistent hashing compare to Rendezvous Hashing (Highest Random Weight)?**
Rendezvous hashing computes `score = hash(key, server_i)` for all $N$ servers and picks the highest score. It achieves uniform distribution and minimal remapping without virtual nodes, running in $O(N)$ per lookup vs. $O(\log(N \cdot V))$ for a hash ring.

---

## 6. Quick Revision Sheet

| Concept | One-Line Summary |
| :--- | :--- |
| **Modulo Hashing Flaw** | `hash(k) % N` remaps almost all keys when $N$ changes |
| **Consistent Hash Ring** | Maps keys and servers onto `[0, 2^64-1]`, routing clockwise |
| **Remapping Cost** | Only $K / N$ keys move on average when adding/removing 1 node |
| **Virtual Nodes** | Multiple ring points per physical server for uniform load & weighted capacity |
| **Replication** | Walk clockwise collecting $R$ *distinct* physical nodes |

<!-- HLD_CODE_TAB -->

# C++ Consistent Hash Ring with Virtual Nodes & Replication — SDE2 LLD Implementation

We'll implement a thread-safe **Consistent Hash Ring** in C++17 supporting:
1. Deterministic 64-bit FNV-1a hashing (cross-process consistent)
2. Configurable **Virtual Nodes (vnodes)** per physical server (supporting heterogeneous server weights)
3. $O(\log(N \cdot V))$ clockwise key lookup via `std::map::lower_bound`
4. **Distinct Physical Replica Selection** (`getReplicaNodes(key, replicationFactor)`)
5. Thread-safe reads/writes using `std::shared_mutex` (concurrent readers, exclusive topology updates)

---

## 1. Design

```text
ConsistentHashRing (shared_mutex)
 ├── ring: std::map<uint64_t, std::string>  (ringPosition -> physicalNodeId)
 ├── nodeVnodes: unordered_map<string, vector<uint64_t>>
 ├── addNode(nodeId, vnodeCount)
 ├── removeNode(nodeId)
 ├── getNode(key) -> clockwise lower_bound with wrap-around
 └── getReplicaNodes(key, R) -> R distinct physical nodes clockwise
```

---

## 2. Complete C++17 Code (`consistent_hash_ring.cpp`)

```cpp
#include <cstdint>
#include <iostream>
#include <map>
#include <mutex>
#include <optional>
#include <shared_mutex>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

using namespace std;

class ConsistentHashRing {
private:
    mutable shared_mutex rwMutex;
    map<uint64_t, string> ring; // ringPosition -> physicalNodeId
    unordered_map<string, vector<uint64_t>> nodePositions;
    size_t defaultVnodes;

    // Deterministic 64-bit FNV-1a hash (consistent across processes/platforms)
    static uint64_t hash64(const string& input) {
        uint64_t hash = 14695981039346656037ULL;
        for (unsigned char c : input) {
            hash ^= static_cast<uint64_t>(c);
            hash *= 1099511628211ULL;
        }
        return hash;
    }

public:
    explicit ConsistentHashRing(size_t vnodesPerNode = 100)
        : defaultVnodes(vnodesPerNode) {
        if (defaultVnodes == 0) {
            throw invalid_argument("vnodesPerNode must be positive.");
        }
    }

    void addNode(const string& nodeId, size_t vnodeCount = 0) {
        if (nodeId.empty()) {
            throw invalid_argument("nodeId cannot be empty.");
        }
        size_t count = (vnodeCount > 0) ? vnodeCount : defaultVnodes;

        unique_lock<shared_mutex> lock(rwMutex);
        if (nodePositions.find(nodeId) != nodePositions.end()) {
            return; // Already registered
        }

        vector<uint64_t> positions;
        positions.reserve(count);

        for (size_t i = 0; i < count; ++i) {
            size_t salt = 0;
            uint64_t pos = 0;
            do {
                string key = nodeId + "#vnode" + to_string(i) + "_" + to_string(salt++);
                pos = hash64(key);
            } while (ring.find(pos) != ring.end());

            ring[pos] = nodeId;
            positions.push_back(pos);
        }

        nodePositions[nodeId] = move(positions);
    }

    bool removeNode(const string& nodeId) {
        unique_lock<shared_mutex> lock(rwMutex);
        auto it = nodePositions.find(nodeId);
        if (it == nodePositions.end()) {
            return false;
        }

        for (uint64_t pos : it->second) {
            ring.erase(pos);
        }
        nodePositions.erase(it);
        return true;
    }

    optional<string> getNode(const string& key) const {
        shared_lock<shared_mutex> lock(rwMutex);
        if (ring.empty()) {
            return nullopt;
        }

        uint64_t h = hash64(key);
        auto it = ring.lower_bound(h);
        if (it == ring.end()) {
            it = ring.begin(); // Wrap clockwise around 0
        }
        return it->second;
    }

    // Returns up to `replicationFactor` distinct physical servers clockwise
    vector<string> getReplicaNodes(const string& key, size_t replicationFactor) const {
        shared_lock<shared_mutex> lock(rwMutex);
        vector<string> replicas;
        if (ring.empty() || replicationFactor == 0) {
            return replicas;
        }

        size_t maxDistinct = min(replicationFactor, nodePositions.size());
        replicas.reserve(maxDistinct);

        unordered_set<string> seenPhysical;
        uint64_t h = hash64(key);
        auto it = ring.lower_bound(h);

        while (replicas.size() < maxDistinct) {
            if (it == ring.end()) {
                it = ring.begin();
            }
            if (seenPhysical.insert(it->second).second) {
                replicas.push_back(it->second);
            }
            ++it;
        }
        return replicas;
    }

    size_t physicalNodeCount() const {
        shared_lock<shared_mutex> lock(rwMutex);
        return nodePositions.size();
    }
};

int main() {
    ConsistentHashRing ring(/*vnodesPerNode=*/150);
    ring.addNode("Cache-Node-A", 150);
    ring.addNode("Cache-Node-B", 150);
    ring.addNode("Cache-Node-C", 300); // 2x hardware capacity -> 2x vnodes

    vector<string> keys = {"user:101", "user:202", "cart:55", "order:999", "session:xyz"};
    unordered_map<string, string> initialMapping;

    cout << "--- Initial Ring Mapping ---\n";
    for (const auto& k : keys) {
        string owner = ring.getNode(k).value_or("NONE");
        initialMapping[k] = owner;
        cout << k << " -> " << owner << "\n";
    }

    // Add a 4th node and verify minimal key remapping
    ring.addNode("Cache-Node-D", 150);
    size_t moved = 0;
    cout << "\n--- After Adding Cache-Node-D ---\n";
    for (const auto& k : keys) {
        string owner = ring.getNode(k).value_or("NONE");
        if (owner != initialMapping[k]) ++moved;
        cout << k << " -> " << owner << (owner != initialMapping[k] ? " (MOVED)" : "") << "\n";
    }
    cout << "Keys moved: " << moved << " / " << keys.size() << "\n";

    // Replication factor = 3 distinct physical nodes
    auto replicas = ring.getReplicaNodes("user:101", 3);
    cout << "\nReplicas for 'user:101' (RF=3): ";
    for (const auto& r : replicas) cout << r << " ";
    cout << "\n";

    return 0;
}
```

---

## 3. Compile and Run

```bash
g++ -std=c++17 -pthread consistent_hash_ring.cpp -o consistent_hash_ring
./consistent_hash_ring
```

---

## 4. Key C++ & SDE2 Walkthrough

- **Reader-Writer Concurrency (`std::shared_mutex`):** Routing lookups (`getNode`, `getReplicaNodes`) acquire a `shared_lock` so hundreds of request threads read the ring concurrently without blocking each other; rare topology changes (`addNode`, `removeNode`) acquire an exclusive `unique_lock`.
- **Distinct Physical Replicas (`seenPhysical`):** Because a physical server has 150 vnodes scattered around the ring, two adjacent ring entries may belong to the same physical machine. `getReplicaNodes()` skips duplicate physical IDs to guarantee true fault-tolerant replication across separate servers.
- **Interview Improvements to Discuss:** Add Bounded-Load capacity caps (`maxLoadPerNode`) to mitigate hot keys and support zone-aware replica placement across Availability Zones.
Topic 5: CAP Theorem & PACELC
