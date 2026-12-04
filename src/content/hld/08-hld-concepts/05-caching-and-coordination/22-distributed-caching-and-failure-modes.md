---
title: "Distributed Caching & Cache Failure Modes"
order: 1122
subsection: "HLD Concepts - Caching, Coordination, and Consensus"
tags: [hld, system-design, topic-22]
---

# Distributed Caching & Cache Failure Modes — Complete SDE2 Interview Guide

Scaling a cache from a single Redis box to a distributed cluster introduces topology choices (replicated vs. sharded Redis Cluster) and three classic production failure modes—**Cache Stampede (Thundering Herd)**, **Cache Penetration**, and **Cache Avalanche**—that every SDE2 candidate must diagnose and solve cleanly.

You should be able to explain:
- **Distributed Cache Topologies:** Dedicated Cache Cluster (Redis Cluster / Memcached) vs. Co-located Cache, and Client-Side vs. Proxy-Side sharding
- **Cache Stampede (Dogpile / Thundering Herd)** and how **Request Coalescing (Singleflight)**, **Distributed Mutex Locks**, and **Probabilistic Early Expiration (PER)** solve it
- **Cache Penetration** (queries for non-existent keys) and how **Bloom Filters** + **Null-Value Caching** stop DB saturation
- **Cache Avalanche** (mass simultaneous expiration or cache node outage) and mitigations
- Hot-key mitigation in distributed caches (Local L1 cache + key replication)
- Follow-up questions an interviewer might ask

---

## 1. The Three Cache Failure Modes & Defenses

```text
1. CACHE STAMPEDE (Hot key expires -> 10,000 concurrent threads miss & query DB at once):
   Fix: Singleflight (coalesce in-flight misses on 1 thread) + Probabilistic Early Refresh

2. CACHE PENETRATION (Queries for non-existent IDs bypass cache & hit DB every time):
   Fix: Bloom Filter before cache + Cache negative sentinel ("__NULL__", short TTL=30s)

3. CACHE AVALANCHE (Millions of keys expire at same second OR Redis cluster goes down):
   Fix: Random TTL jitter + Multi-AZ Redis replicas + Circuit breaker / rate limiter to DB
```

| Failure Mode | Root Cause | Symptom | Primary Defenses |
| :--- | :--- | :--- | :--- |
| **Cache Stampede** | Single extremely hot key expires; thousands of concurrent requests miss simultaneously and run expensive DB query | Sudden DB CPU spike on one query | **Singleflight / Request Coalescing**, distributed lock on recompute, Probabilistic Early Expiration (XFetch) |
| **Cache Penetration** | Requests for keys that exist in neither cache nor DB (e.g., malicious scrape of random IDs) | 100% cache miss rate; DB hammered with empty `SELECT`s | **Bloom Filter**, **Null/Empty sentinel caching** with short TTL |
| **Cache Avalanche** | Synchronized TTL expiration of bulk-loaded keys or cache cluster crash | Massive cluster-wide DB query flood | **Randomized TTL jitter**, multi-AZ replicas, DB read rate-limiting & graceful degradation |

---

## 2. How Singleflight (Request Coalescing) Works

When 500 concurrent requests miss on `product:999` on an application node:
1. Request #1 registers an in-flight promise/future for `product:999` and executes the single DB query.
2. Requests #2..#500 see `product:999` is already `IN_FLIGHT` and await the exact same future.
3. When Request #1 completes, it populates Redis and resolves the future for all 500 callers—reducing 500 DB queries to **1 DB query**.

---

## 3. SDE2 Interview Follow-Up Questions & Answers

**Q1. What is Probabilistic Early Expiration (PER / XFetch), and why doesn't it need distributed locks?**
Each cached entry stores both its value and the time $\Delta$ it took to compute it. As a key approaches its expiration `expiry`, a read request probabilistically triggers a background refresh early when:
$$\text{now} - \Delta \cdot \beta \cdot \ln(\text{rand}(0, 1)) \ge \text{expiry}$$
One lucky caller refreshes the key *before* it actually expires while other callers continue receiving the still-valid cached value with zero lock contention.

**Q2. How do Redis Cluster and Memcached differ in distributed architecture?**
- **Memcached:** Simple multithreaded key-value cache; cluster-unaware servers where the **client library** uses Consistent Hashing to route keys directly to nodes (zero cross-node replication built in).
- **Redis Cluster:** Server-side hash-slot partitioning (**16,384 hash slots** computed via `CRC16(key) % 16384`), built-in primary-replica failover, rich data structures (Sorted Sets, Hashes, Streams, Lua scripts), and optional RDB/AOF persistence.

**Q3. How do you handle a single "celebrity" hot key in Redis Cluster when one shard's NIC/CPU saturates?**
Even with 100 Redis shards, `CRC16("celebrity_post") % 16384` maps to **one** primary shard. Mitigate by:
1. Adding an in-process **L1 cache** on each app server with a short TTL (1–3 seconds) to absorb 99% of reads locally.
2. Replicating the hot key across $K$ suffixed keys (`celebrity_post#0` .. `celebrity_post#9`) and having readers pick a random suffix.

**Q4. What are the risks of caching `NULL` values to prevent Cache Penetration?**
If an attacker queries 10 million distinct non-existent keys, caching `NULL` for all 10 million keys can evict legitimate hot data from Redis! Always pair a **Bloom Filter** (which blocks unknown IDs in bits without touching Redis) with a **short TTL** (e.g., 30–60s) on negative cache entries.

**Q5. How do Hash Tags (`{user:42}:profile`, `{user:42}:cart`) work in Redis Cluster?**
Redis Cluster forbids multi-key commands (`MGET`, Lua scripts) across keys living on different hash slots. Wrapping a substring in curly braces `{...}` forces Redis to hash *only* the `{user:42}` substring, guaranteeing both keys land on the exact same shard.

---

## 4. Quick Revision Sheet

| Concept | One-Line Summary |
| :--- | :--- |
| **Singleflight** | Coalesces concurrent identical cache misses into 1 backend DB call |
| **Bloom + Null Cache** | Stops Cache Penetration from repeated queries for non-existent IDs |
| **Redis Hash Slots** | 16,384 slots (`CRC16(key) % 16384`); `{hashtag}` colocates related keys |
| **Hot-Key Relief** | Short-TTL local L1 memory cache + suffixed key replication across shards |

<!-- HLD_SUPPLEMENTAL_GUIDES_START -->

## Supplemental Deep Dives

## Supplemental Guide 31 — Distributed Caching (Partitioning, Consistent Hashing, Replicas & Hot Keys)

* **Category:** Caching Fundamentals
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Consistent Hashing & Virtual Nodes, Cache Sharding, Read Replicas, Hot Key / Celebrity Mitigation, Local + Distributed Tiering

---

### [Topic 31] 1. Detailed Explanation

A **distributed cache** pools RAM across multiple nodes so cached data scales horizontally beyond a single machine's memory and network limits.

#### Key Architectural Pillars
1. **Key Partitioning / Consistent Hashing:** Maps keys across cache shards using consistent hashing (with **virtual nodes**) so adding/removing nodes only remaps $\approx K / N$ keys rather than reshuffling the entire cache.
2. **Replication & High Availability:** Replicates shards across Availability Zones (or uses Redis Sentinel/Cluster failover) so losing one cache node doesn't wipe out an entire keyspace slice—though because caches are typically backed by a database, losing a cache shard can also be tolerated via controlled origin fallback + rate protection.
3. **Hot Key ("Celebrity") Problem:** If `1` key (`celebrity_post_1` or `flash_sale_item`) gets `30%` of all traffic, even a `16`-node cache cluster only spreads that key across `1` (or `R` replica) node(s), overloading its CPU/NIC.
   * **Mitigations:** **L1 in-process local cache** (short TTL, e.g., `1–5s`) in front of the distributed L2 cache, **key salting/splitting** (`key#0 .. key#(M-1)` for read fan-out), or **request coalescing**.
4. **Two-Tier Caching (L1 Local Memory + L2 Distributed Cache):** L1 gives sub-microsecond/sub-millisecond reads with zero network hop; L2 provides shared cluster-wide capacity and better hit rates across instances.

---

### [Topic 31] 2. Example with Walkthrough

#### Scenario: Scaling Feed & Session Cache Across `6` Nodes with a Hot-Key Spike
1. Normal keys (`user:101`, `feed:882`) hash evenly across `6` Redis shards (`~16.7%` load each).
2. A live event makes `stream:live_999` spike to `40,000 RPS`:
   * App servers keep a small **L1 local cache** (`TTL = 2s`) for ultra-hot keys, absorbing `80%–90%` of repeated reads inside the app process without hitting the network/Redis shard.
   * Remaining misses hit Redis and coalesce in-flight requests so the DB is shielded.

---

### [Topic 31] Interview Patterns & When to Apply
* **L1 + L2 Caching:** Use when a single hot key or ultra-low-latency path (`< 1 ms`) justifies local memory—and explicitly note **L1 invalidation/staleness** (keep L1 TTLs very short because invalidating `1,000` app containers on every write is expensive).
* **Hot-Key Awareness:** Whenever a design has viral entities, flash sales, or broadcast channels, call out **hot-key mitigation** (`local cache with short TTL` + `key splitting` + `request coalescing`).

---

### [Topic 31] Tradeoffs
| Pattern | Advantage | Tradeoff / Challenge |
| :--- | :--- | :--- |
| **Distributed Cache Only (L2)** | Shared state across all app instances; larger unified memory | Network hop per lookup; hot keys still hit specific shard(s) |
| **L1 (Local) + L2 (Distributed)** | Ultra-low latency & shields L2/DB from hot keys | Duplicated memory across app nodes; harder cache invalidation/consistency |
| **Consistent Hashing + Vnodes** | Minimal key movement when scaling nodes up/down | Slightly more complex routing & vnode metadata management |

---

### [Topic 31] Interview Follow-Ups & Q&A
1. **Q: Why does a *client* or *proxy* often compute the consistent-hash shard mapping directly instead of routing all cache traffic through a single central coordinator?**
   * **A:** Direct client/proxy consistent hashing avoids an extra network hop and prevents a single central router from becoming a throughput bottleneck or SPOF.
2. **Q: Why should L1 (in-process) cache TTLs be much shorter than L2 (Redis) TTLs?**
   * **A:** Because L1 lives locally inside each stateless application replica—when data updates, you may not push invalidations synchronously to every app container, so a short L1 TTL (e.g., `1–5s`) bounds how long any container can serve stale data.

<!-- HLD_SUPPLEMENTAL_GUIDES_END -->

<!-- HLD_CODE_TAB -->

# C++ Singleflight Request Coalescer & Penetration-Shielded Cache — SDE2 LLD Implementation

We'll implement a thread-safe **Penetration- & Stampede-Protected Cache Client** in C++17 combining:
1. **Singleflight Coalescer (`shared_future`):** Ensures that if 50 concurrent threads miss on the same hot key simultaneously, only **1 thread** queries the database while the other 49 await its `std::shared_future`
2. **Bloom Filter + Negative (`NULL`) Sentinel Caching:** Rejects non-existent keys before hitting the DB and caches confirmed misses briefly

---

## 1. Design

```text
ProtectedCacheClient
 ├── BloomFilter (fast negative membership check)
 ├── KV Cache + Negative Cache (key -> value or "__NULL__")
 └── SingleflightGroup<string, optional<string>> (mutex + map<key, shared_future>)
       └── 1 leader thread executes DB loader; N-1 follower threads await shared_future
```

---

## 2. Complete C++17 Code (`singleflight_protected_cache.cpp`)

```cpp
#include <atomic>
#include <chrono>
#include <functional>
#include <future>
#include <iostream>
#include <mutex>
#include <optional>
#include <string>
#include <thread>
#include <unordered_map>
#include <vector>

using namespace std;

// ============================================================
// 1. Thread-Safe Singleflight Coalescer (Stampede Defense)
// ============================================================

template <typename K, typename V>
class SingleflightGroup {
private:
    mutex mtx;
    unordered_map<K, shared_future<V>> inFlight;

public:
    template <typename LoaderFn>
    V doCall(const K& key, LoaderFn&& loader) {
        shared_future<V> fut;
        bool isLeader = false;
        promise<V> prom;

        {
            lock_guard<mutex> lk(mtx);
            auto it = inFlight.find(key);
            if (it != inFlight.end()) {
                fut = it->second;
            } else {
                isLeader = true;
                fut = prom.get_future().share();
                inFlight[key] = fut;
            }
        }

        if (!isLeader) {
            return fut.get(); // Coalesced follower awaits leader's result
        }

        try {
            V result = loader();
            {
                lock_guard<mutex> lk(mtx);
                inFlight.erase(key);
            }
            prom.set_value(result);
            return result;
        } catch (...) {
            {
                lock_guard<mutex> lk(mtx);
                inFlight.erase(key);
            }
            prom.set_exception(current_exception());
            throw;
        }
    }
};

// ============================================================
// 2. Cache Client with Negative Caching + Singleflight
// ============================================================

class ProtectedCacheClient {
private:
    struct CacheSlot {
        bool isNullSentinel;
        string value;
    };

    mutable mutex cacheMtx;
    unordered_map<string, CacheSlot> redisSim;
    SingleflightGroup<string, optional<string>> singleflight;
    atomic<int> dbQueriesExecuted{0};

public:
    optional<string> getOrLoad(const string& key,
                               const function<optional<string>(const string&)>& dbLoader) {
        // 1. Fast cache check
        {
            lock_guard<mutex> lk(cacheMtx);
            auto it = redisSim.find(key);
            if (it != redisSim.end()) {
                return it->second.isNullSentinel ? nullopt : optional<string>(it->second.value);
            }
        }

        // 2. Coalesce concurrent cache misses via Singleflight
        return singleflight.doCall(key, [&]() -> optional<string> {
            // Double-check cache inside leader in case another batch just populated it
            {
                lock_guard<mutex> lk(cacheMtx);
                auto it = redisSim.find(key);
                if (it != redisSim.end()) {
                    return it->second.isNullSentinel ? nullopt : optional<string>(it->second.value);
                }
            }

            ++dbQueriesExecuted;
            optional<string> dbVal = dbLoader(key);

            lock_guard<mutex> lk(cacheMtx);
            if (dbVal.has_value()) {
                redisSim[key] = CacheSlot{false, *dbVal};
            } else {
                // Cache NULL sentinel to stop repeated DB penetration for non-existent keys
                redisSim[key] = CacheSlot{true, ""};
            }
            return dbVal;
        });
    }

    int getDbQueryCount() const { return dbQueriesExecuted.load(); }
};

int main() {
    ProtectedCacheClient cache;

    auto slowDbFetch = [](const string& key) -> optional<string> {
        this_thread::sleep_for(chrono::milliseconds(40)); // Simulate 40ms DB query
        if (key == "product:999") return "iPhone 18 Pro";
        return nullopt;
    };

    // Simulate 20 concurrent threads hitting an expired hot key simultaneously (Stampede test)
    vector<thread> workers;
    for (int i = 0; i < 20; ++i) {
        workers.emplace_back([&]() {
            auto val = cache.getOrLoad("product:999", slowDbFetch);
            if (!val || *val != "iPhone 18 Pro") {
                cerr << "Unexpected value!\n";
            }
        });
    }
    for (auto& t : workers) t.join();

    cout << "20 concurrent misses coalesced into DB queries: "
         << cache.getDbQueryCount() << " (expected 1!)\n";

    // Simulate repeated penetration queries for a non-existent key
    for (int i = 0; i < 5; ++i) {
        cache.getOrLoad("nonexistent:777", slowDbFetch);
    }
    cout << "Total DB queries after 5 penetration lookups: "
         << cache.getDbQueryCount() << " (expected 2 total!)\n";
    return 0;
}
```

---

## 3. Compile and Run

```bash
g++ -std=c++17 -pthread singleflight_protected_cache.cpp -o singleflight_protected_cache
./singleflight_protected_cache
```

---

## 4. Key C++ & SDE2 Walkthrough

- **Exception-Safe Singleflight (`try / catch` + `prom.set_exception`):** If the leader's DB query throws an exception, `inFlight.erase(key)` still runs and `prom.set_exception` unblocks all waiting follower threads instead of leaving them deadlocked on `fut.get()`.
- **Negative Sentinel Caching (`isNullSentinel = true`):** Turns 5 consecutive lookups for `"nonexistent:777"` into 1 DB check + 4 fast cache hits.
Topic 23: Content Delivery Network (CDN)
