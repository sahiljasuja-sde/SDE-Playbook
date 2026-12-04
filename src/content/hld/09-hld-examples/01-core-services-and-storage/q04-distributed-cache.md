---
title: "Q4: Design a Distributed Cache"
order: 1304
subsection: "HLD Examples - Core Services and Storage"
tags: [hld, system-design, example, q04]
---

# Q4: Design a Distributed Cache — Comprehensive SDE2 HLD Interview Guide

## 1. Problem Overview & Interview Positioning
A distributed cache is a horizontally scalable, low-latency in-memory key-value layer (`< 10 ms`, often sub-millisecond in-region) designed to absorb read/write bursts (`100M` QPS across a cluster) and protect backing databases and compute tiers.

In interviews (e.g., Microsoft, Databricks), Q4 tests **eviction policies (LRU, LFU, TTL), consistent hashing/slot routing, cache stampede and hot-key mitigations, replication/failover, and persistence/memory trade-offs**.

---

## 2. Clarifying Questions to Ask First
1. **Access & Eviction Semantics:** What is the default eviction policy (LRU, LFU, TTL-only) and max item size?
2. **Persistence & Durability:** Is pure volatile in-memory acceptable, or do we need snapshots (RDB) / append-only logs (AOF) for faster warm-up after restarts?
3. **Routing & Topology:** Will clients route directly via consistent hashing/cluster topology or go through a proxy/shard router?
4. **Concurrency & Hot Keys:** Are there extreme hot keys (viral items) or bursty cache misses on expiry?
5. **Consistency & Failover:** What happens on primary node failure—fail over to a replica (with potential async replication window) or lose that shard's keys?

---

## 3. Capacity Estimation & Back-of-the-Envelope Math
Target: `100M` QPS cluster-wide with sub-`10 ms` latency and memory beyond a single node.
- **Throughput:** Across, say, `100` cache nodes, `100M` QPS $\approx 1\text{M ops/sec/node}$ (or across `200` nodes, `500k ops/sec/node`). Notice how single-threaded engines per core hit CPU/network ceiling earlier than RAM, making **sharding + multi-core/multi-instance parallelism** essential.
- **Memory Sizing:** Suppose `500M` cached items averaging `400 bytes` (key + value + pointer/header overhead $\approx 1.5\text{x}$ raw data):
  - Raw data: `500M * 400 B` $\approx 200\text{ GB}$.
  - With overhead & fragmentation (`~1.5x`): `~300 GB` total memory across shards (e.g., `60` nodes with `5–8 GB` usable cache each, leaving OS/replication headroom).

---

## 4. API Design & Data Model

### Core Operations
- `GET(key) -> value | MISS`
- `SET(key, value, ttl_seconds?) -> OK`
- `DELETE(key) -> DELETED | NOT_FOUND`
- Optional batch/atomic primitives: `MGET(keys)`, `MSET(pairs)`, `INCR(key)`, `CAS(key, expected, new_val)`.

### Internal Entry Layout
- Logical entry: `(key, value, expires_at_ms, last_access_or_freq_meta, flags)`.
- Index + ordering structures: Hash table (`O(1)` lookup by `key`) paired with a doubly linked list (`LRU`) or frequency buckets (`LFU`).

---

## 5. High-Level Architecture & Real-World Engineering Examples

```text
Clients ---> [Client Ring / Cluster Proxy]
                 |--- Consistent Hash / Hash Slots ---> [Shard 1 (Primary + Replica)]
                 |                                      [Shard 2 (Primary + Replica)]
                 +--- Optional Local L1 Cache (short TTL, hot-key shield)
```

### Real-World Examples & Industry Patterns
- **Redis & Memcached:** Memcached uses a multithreaded slab allocator with client-side consistent hashing and no built-in cross-node replication; Redis uses hash slots (`16,384` slots in Redis Cluster), rich structures, optional persistence, and primary-replica failover.
- **Request Coalescing (Singleflight) & Probabilistic Early Expiration (XFetch):** Widely used at high-QPS services to prevent thousands of concurrent callers from hitting the origin DB when a hot cache key expires.

---

## 6. How to Answer Theoretically in an Interview (Model Script)
1. **Partitioning & Eviction:** *"To scale beyond one machine's RAM at 100M QPS, I'll shard keys across nodes via consistent hashing (or hash slots) and pair an `O(1)` hash map with LRU/LFU + TTL eviction per shard."*
2. **Failure Modes First:** *"At high QPS, expired hot keys cause a cache stampede and celebrity keys overload one shard—so I'll combine singleflight/early refresh, short-TTL local L1 caching or key salting for hot keys, and replica failover."*
3. **State Trade-off:** *"Because a cache is an accelerator rather than the sole source of truth, I'll default to fast volatile memory with bounded TTLs rather than paying heavy synchronous disk latency on every write."*

---

## 7. Deep-Dive Follow-Up Topics & Detailed Explanations

### Follow-Up 1: How do you prevent Cache Stampede (Thundering Herd) when a key expires?
When a popular key expires under heavy concurrency, hundreds/thousands of threads miss and query the backing store simultaneously:
- **Singleflight / Request Coalescing:** Per app host (or coordinator), coalesce concurrent misses for the *same* key into a single upstream fetch and fan out the result to all waiters.
- **Probabilistic Early Expiration (PER / XFetch):** Recompute/refresh a key slightly *before* its TTL expires with probability rising as `now` approaches `expires_at`, scaled by recompute duration.
- **Distributed Lock / Lease on Miss:** Only the lease holder recomputes; others wait briefly or serve a short stale fallback.

### Follow-Up 2: How do you handle a massive hot-key (e.g., viral post or celebrity profile)?
Sharding by `key` spreads *distinct* keys, not one ultra-hot key:
- **In-process L1 Cache:** Cache hot keys in local memory with a very short TTL (`1–5s`) to absorb massive read spikes before they reach the distributed cache.
- **Hot-Key Splitting / Salting:** Replicate `hot_key` across `K` suffixed keys (`hot_key:0` .. `hot_key:K-1`) and have readers pick a random suffix `0..K-1`.
- **Read Replicas:** Add read replicas on the hot shard if reads exceed primary capacity.

### Follow-Up 3: How do you handle master node failure without losing active cache items?
- Use **primary-replica replication** per shard and automated **leader election / failover** (e.g., Sentinel/Raft/cluster bus).
- Understand the trade-off: **asynchronous replication** is fast (`< 1 ms` write) but can lose recently written keys if the primary dies before replication; **synchronous/quorum replication** reduces data loss at the cost of higher write latency.

<!-- HLD_CODE_TAB -->

# Q4: C++17 LLD Implementation & Interview Follow-Ups — Distributed Cache

## 1. LLD Design Overview
This C++17 implementation models a sharded **Distributed Cache** with:
- `ShardedLruCache`: Routes keys across `numShards` using a 64-bit hash, where each shard provides `O(1)` `get`/`put`/`erase` via a hash map + doubly linked list (`std::list` + `std::unordered_map` iterator) and lazy TTL expiration.
- `SingleflightCoalescer`: Coalesces concurrent `getOrLoad(key, loader)` calls for the same missing key onto a single `loader()` execution using `std::shared_future`.

---

## 2. Complete C++17 Code (`distributed_cache_lld.cpp`)

```cpp
#include <cstdint>
#include <functional>
#include <future>
#include <iostream>
#include <list>
#include <mutex>
#include <optional>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

static uint64_t hash64(const string& s) {
    uint64_t h = 14695981039346656037ULL;
    for (unsigned char c : s) {
        h ^= static_cast<uint64_t>(c);
        h *= 1099511628211ULL;
    }
    return h;
}

class Singleflight {
private:
    mutex mtx;
    unordered_map<string, shared_future<string>> inflight;

public:
    string run(const string& key, const function<string()>& fn) {
        shared_future<string> fut;
        bool owner = false;
        promise<string> prom;

        {
            lock_guard<mutex> lk(mtx);
            auto it = inflight.find(key);
            if (it != inflight.end()) {
                fut = it->second;
            } else {
                owner = true;
                fut = prom.get_future().share();
                inflight[key] = fut;
            }
        }

        if (!owner) {
            return fut.get();
        }

        try {
            string val = fn();
            {
                lock_guard<mutex> lk(mtx);
                inflight.erase(key);
            }
            prom.set_value(val);
            return val;
        } catch (...) {
            {
                lock_guard<mutex> lk(mtx);
                inflight.erase(key);
            }
            prom.set_exception(current_exception());
            throw;
        }
    }
};

class LruShard {
private:
    struct Node {
        string key;
        string value;
        long long expiresAtMs; // -1 = no TTL
    };

    size_t capacity;
    mutable mutex mtx;
    list<Node> lru; // front = MRU, back = LRU
    unordered_map<string, list<Node>::iterator> index;

public:
    explicit LruShard(size_t cap) : capacity(cap) {
        if (capacity == 0) throw invalid_argument("Shard capacity must be > 0");
    }

    optional<string> get(const string& key, long long nowMs) {
        lock_guard<mutex> lk(mtx);
        auto it = index.find(key);
        if (it == index.end()) return nullopt;

        if (it->second->expiresAtMs != -1 && nowMs >= it->second->expiresAtMs) {
            lru.erase(it->second);
            index.erase(it);
            return nullopt;
        }

        lru.splice(lru.begin(), lru, it->second);
        return it->second->value;
    }

    void put(const string& key, const string& value, long long nowMs, long long ttlMs = -1) {
        lock_guard<mutex> lk(mtx);
        long long exp = (ttlMs > 0) ? (nowMs + ttlMs) : -1;

        auto it = index.find(key);
        if (it != index.end()) {
            it->second->value = value;
            it->second->expiresAtMs = exp;
            lru.splice(lru.begin(), lru, it->second);
            return;
        }

        if (index.size() >= capacity) {
            const string& victimKey = lru.back().key;
            index.erase(victimKey);
            lru.pop_back();
        }

        lru.push_front(Node{key, value, exp});
        index[key] = lru.begin();
    }
};

class DistributedCache {
private:
    vector<unique_ptr<LruShard>> shards;
    Singleflight singleflight;

    size_t shardIdx(const string& key) const {
        return static_cast<size_t>(hash64(key) % shards.size());
    }

public:
    DistributedCache(size_t numShards, size_t perShardCapacity) {
        if (numShards == 0) throw invalid_argument("numShards must be > 0");
        shards.reserve(numShards);
        for (size_t i = 0; i < numShards; ++i) {
            shards.push_back(make_unique<LruShard>(perShardCapacity));
        }
    }

    optional<string> get(const string& key, long long nowMs) {
        return shards[shardIdx(key)]->get(key, nowMs);
    }

    void put(const string& key, const string& value, long long nowMs, long long ttlMs = -1) {
        shards[shardIdx(key)]->put(key, value, nowMs, ttlMs);
    }

    string getOrLoad(const string& key, long long nowMs, long long ttlMs,
                     const function<string()>& originLoader) {
        if (auto cached = get(key, nowMs)) {
            return *cached;
        }
        return singleflight.run(key, [&]() -> string {
            if (auto rechecked = get(key, nowMs)) {
                return *rechecked;
            }
            string loaded = originLoader();
            put(key, loaded, nowMs, ttlMs);
            return loaded;
        });
    }
};

int main() {
    DistributedCache cache(/*numShards=*/4, /*perShardCapacity=*/2);

    cache.put("cfg:feature_x", "enabled", 1000, /*ttlMs=*/500);
    cout << "Get at t=1200: " << cache.get("cfg:feature_x", 1200).value_or("MISS") << "\n";
    cout << "Get at t=1600 (expired): " << cache.get("cfg:feature_x", 1600).value_or("MISS") << "\n";

    int dbCalls = 0;
    auto slowOrigin = [&]() {
        ++dbCalls;
        return "hot_catalog_v2";
    };

    // Simulate 8 concurrent threads missing on the same key
    vector<thread> threads;
    for (int i = 0; i < 8; ++i) {
        threads.emplace_back([&]() {
            string v = cache.getOrLoad("hot:item_1", 2000, 10000, slowOrigin);
            (void)v;
        });
    }
    for (auto& t : threads) t.join();

    cout << "Concurrent misses coalesced into origin calls: " << dbCalls << "\n";
    return 0;
}
```

---

## 3. Compile & Run
```bash
g++ -std=c++17 -pthread distributed_cache_lld.cpp -o distributed_cache_lld
./distributed_cache_lld
```

---

## 4. Code Walkthrough & Follow-Up Questions

### Code Walkthrough
- **Per-Shard Locking (`LruShard`):** Isolates mutex contention to a single shard rather than locking the entire distributed cache on every `get`/`put`.
- **Double-Check Inside `Singleflight::run`:** After acquiring leadership for `key`, `getOrLoad` checks the cache once more in case another call just populated it right before leadership was acquired.

### Implementation-Focused Follow-Ups
1. **Why is `std::list::splice` preferred over erasing and re-inserting a node on a cache hit?**
   - `splice` moves the existing list node's pointers in `O(1)` time without heap allocation/deallocation and keeps iterators valid.
2. **What happens if `originLoader()` throws an exception inside `Singleflight::run`?**
   - `inflight.erase(key)` runs in the `catch (...)` block and `prom.set_exception(...)` propagates the exception to all waiting threads so none hang forever.
3. **If we resize `numShards` from `4` to `8` using `hash64(key) % shards.size()`, what happens?**
   - Plain modulo remaps most keys across shards; in production, use a consistent hash ring or fixed hash slots (`16,384` slots) so only a subset of keys moves during resharding.
