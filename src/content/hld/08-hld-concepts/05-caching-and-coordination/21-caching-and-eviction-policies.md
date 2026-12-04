---
title: "Caching & Eviction Policies"
order: 1121
subsection: "HLD Concepts - Caching, Coordination, and Consensus"
tags: [hld, system-design, topic-21]
---

# Caching & Eviction Policies — Complete SDE2 Interview Guide

Caching is the single most common lever for slashing read latency from tens of milliseconds (disk/DB) to sub-millisecond RAM lookups while shielding databases from read saturation. At SDE2 level, you must compare caching read/write strategies, explain how **LRU**, **LFU**, and **W-TinyLFU** work internally, and handle **cache invalidation** race conditions.

You should be able to explain:
- **Cache-Aside (Lazy Loading)** vs. **Read-Through** vs. **Write-Through** vs. **Write-Behind (Write-Back)** vs. **Write-Around**
- How **LRU** (`O(1)` HashMap + Doubly Linked List) and **LFU** (`O(1)` frequency buckets) work and why scan-resistance matters
- Why **Cache Invalidation** is hard (concurrent read-miss vs. write race condition) and why deleting cache on write beats updating cache
- TTL jitter to prevent synchronized mass cache expirations
- Follow-up questions an interviewer might ask

---

## 1. Caching Read & Write Strategies

```text
Cache-Aside (Lazy Loading — Most Common):
  Read:  App -> Cache HIT? Return : Read DB -> Populate Cache -> Return
  Write: App -> Write DB -> DELETE (invalidate) Cache Key

Write-Through:
  Write: App -> Cache -> Synchronously writes to DB -> ACK both

Write-Behind (Write-Back):
  Write: App -> Cache (ACKs immediately) ~~~(Async batched flush)~~~> DB
```

| Strategy | Read Latency | Write Latency | Consistency | Failure / Data Loss Risk | Best Fit |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Cache-Aside** | Fast on hit; 1 extra hop on miss | Fast (writes DB + deletes key) | Eventual (brief window on race) | Low; DB is source of truth | General-purpose read-heavy workloads |
| **Read-Through** | Same as Cache-Aside; cache provider loads DB | N/A | Eventual | Low | Clean abstraction when cache supports loader plugins |
| **Write-Through** | Fast (cache always warm on written keys) | Higher (2 sequential writes) | Strong (cache & DB updated together) | Low | Workloads where written data is immediately read back |
| **Write-Behind** | Fast | **Lowest** (memory ACK only) | Eventual in DB | **High** (cache crash before flush loses writes!) | High-frequency counters, telemetry, write-coalescing |
| **Write-Around** | Miss on newly written items | Fast (bypasses cache) | Eventual | Low | Write-once / rarely-read logs (avoids polluting cache) |

---

## 2. Eviction Policies: LRU, LFU & W-TinyLFU

| Policy | Evicts | Data Structure ($O(1)$) | Strength | Weakness |
| :--- | :--- | :--- | :--- | :--- |
| **LRU (Least Recently Used)** | Item untouched longest | `unordered_map` + Doubly Linked List | Simple, adapts well to temporal locality | **Scan-polluted:** A one-time full table scan flushes out hot items |
| **LFU (Least Frequently Used)** | Item with lowest access count | `unordered_map` + Map of `freq -> DLL` | Keeps long-term popular items | **Cache pollution by old items:** Item popular last month stays forever even if cold now |
| **W-TinyLFU (Caffeine)** | Admits new items only if frequency > eviction victim | Window LRU + Count-Min Sketch + Segmented LRU | Near-optimal hit rates + scan-resistant + aging | Slightly higher implementation complexity |

---

## 3. The Classic Cache-Aside Race Condition

Why does **Delete Cache on Write** still have a rare race condition, and how is it mitigated?
1. Thread A gets a **cache miss** and reads old value `V1` from DB.
2. Before Thread A writes `V1` to Redis, Thread B updates DB to `V2` and **deletes** the key from Redis.
3. Thread A finally writes stale `V1` into Redis—leaving `V1` stuck until TTL expires!
- **Mitigations:** Always attach a bounded **TTL** (+ random jitter), use **delayed double-delete** (delete cache, update DB, sleep ~50 ms, delete cache again), or stream DB binlog/WAL changes via **CDC (Debezium -> Kafka)** to invalidate/update cache in strict commit order.

---

## 4. SDE2 Interview Follow-Up Questions & Answers

**Q1. On a database write in Cache-Aside, why should you `DELETE` the cache key instead of `SET`ting the new value in cache?**
1. **Race conditions:** Two concurrent writes (`W1` then `W2`) can execute in order `W1 -> W2` in the DB, but arrive at Redis out of order (`W2` then `W1`), leaving stale `W1` cached. Deleting is idempotent.
2. **Wasted memory/compute:** If a value is updated 10 times before anyone reads it, computing and caching all 10 intermediate views wastes RAM and CPU.

**Q2. What is Cache Avalanche, and how does TTL Jitter prevent it?**
If 50,000 keys are loaded at `12:00:00` with an identical `TTL = 3600s`, all 50,000 keys expire simultaneously at `13:00:00`, triggering a massive spike of DB queries. Adding random jitter (`TTL = 3600 + random(0, 300)`) spreads expirations smoothly over 5 minutes.

**Q3. When is local in-process L1 caching (e.g., inside C++ app memory) dangerous compared to centralized Redis L2 caching?**
Local L1 caches have zero network latency (~50 ns vs. ~0.5 ms for Redis), **but** different app instances can serve inconsistent versions of the same entity until their local TTLs expire. Keep L1 TTLs very short (1–5 seconds) or broadcast invalidations via Redis Pub/Sub.

**Q4. How does Redis approximate LRU without maintaining a full doubly linked list across millions of keys?**
To save pointer memory overhead (16 bytes per node), Redis stores a compact 24-bit idle timestamp per key and samples $K$ random keys (default `maxmemory-samples = 5`), evicting the sampled key with the oldest idle time—achieving nearly identical hit rates to exact LRU at a fraction of the RAM.

---

## 5. Quick Revision Sheet

| Concept | One-Line Summary |
| :--- | :--- |
| **Cache-Aside** | App checks cache -> on miss loads DB -> on write updates DB & deletes cache |
| **Write-Through vs. Behind** | Sync DB + cache write vs. async batched DB flush (fast writes, data-loss risk) |
| **LRU vs. LFU** | Recency (`O(1)` Map+DLL) vs. Frequency (`O(1)` freq-bucket DLLs) |
| **TTL Jitter** | Randomizes expiry (`TTL + rand(0, jitter)`) to prevent synchronized cache avalanche |

<!-- HLD_SUPPLEMENTAL_GUIDES_START -->

## Supplemental Deep Dives

## Supplemental Guide 28 — Caching 101 (Hit Ratio, TTL, Stampedes, Penetration & Avalanche)

* **Category:** Caching Fundamentals
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Cache Hit Ratio, TTL & Stale-While-Revalidate, Cache Stampede / Dogpile, Cache Penetration, Cache Avalanche

---

### [Topic 28] 1. Detailed Explanation

**Caching** stores frequently accessed or expensive-to-compute data in a **faster storage tier** (typically in-memory RAM or local SSD/edge nodes) so subsequent reads avoid slower backing stores (databases, downstream microservices, or disk/network I/O).

#### Key Metrics & Mechanics
* **Cache Hit Ratio:** $\frac{\text{Cache Hits}}{\text{Cache Hits} + \text{Cache Misses}}$. Even an `85%–95%` hit rate can cut database load by `7x–20x` and dramatically lower `p99` read latency.
* **TTL (Time-To-Live):** Expiration duration on cached entries to bound staleness and reclaim memory automatically.
* **Cache Stampede (Thundering Herd / Dogpile):** A popular cache key expires (or isn't cached yet) under high concurrency, causing hundreds/thousands of concurrent requests to miss simultaneously and hammer the origin/database.
* **Cache Penetration:** Requests query **non-existent keys** that are never in the cache and don't exist in the database—every request misses and hits the DB. Mitigate by **caching negative/null results with a short TTL** or guarding with a **Bloom filter**.
* **Cache Avalanche:** A large batch of cache keys expires at the **exact same timestamp** (e.g., identical `TTL = 3600s` set at startup/bulk load) or the cache cluster goes down, flooding the origin at once. Mitigate by **adding jitter to TTLs** (`TTL + random(0, jitter)`) and using **circuit breakers / fallbacks / multi-AZ cache replicas**.

---

### [Topic 28] 2. Example with Walkthrough

#### Scenario: Preventing a Cache Stampede on a Hot Product (`GET /products/hot_1`)
* Suppose `product:hot_1` receives `5,000 RPS` and its `60s` TTL expires at `t = 60.0s`:
  1. **Without Protection:** `~80` requests arrive within `15 ms` right after `t = 60.0s`, all see a cache miss, and all `80` run `SELECT * FROM products WHERE id = 'hot_1'` simultaneously.
  2. **With Mutex / Single-Flight (Request Coalescing) or Lease:** Only **one** request acquires the recompute lock (or lease) for `product:hot_1`, queries the DB once (`12 ms`), populates the cache, and releases the lock—while other concurrent waiters either wait briefly for the populated key or (with **stale-while-revalidate**) immediately receive the slightly stale value while a background worker refreshes it.

---

### [Topic 28] 3. C++ Example: Single-Flight / Coalesced Cache Lookup Pattern

```cpp
#include <chrono>
#include <condition_variable>
#include <functional>
#include <mutex>
#include <string>
#include <unordered_map>
#include <unordered_set>
using namespace std;

template <typename Value>
class CoalescedCache {
private:
    struct Entry {
        Value value;
        chrono::steady_clock::time_point expiresAt;
    };

    mutex mu_;
    condition_variable cv_;
    unordered_map<string, Entry> store_;
    unordered_set<string> inFlightKeys_;

public:
    Value getOrLoad(const string& key,
                    chrono::milliseconds ttl,
                    const function<Value()>& loader) {
        unique_lock<mutex> lock(mu_);
        while (true) {
            auto now = chrono::steady_clock::now();
            auto it = store_.find(key);
            if (it != store_.end() && now < it->second.expiresAt) {
                return it->second.value;
            }

            // If another thread is already loading this key, wait until it finishes
            if (inFlightKeys_.count(key) > 0) {
                cv_.wait(lock, [&]() { return inFlightKeys_.count(key) == 0; });
                continue;
            }

            // Claim responsibility for loading `key`
            inFlightKeys_.insert(key);
            lock.unlock();

            Value loaded;
            try {
                loaded = loader();
            } catch (...) {
                lock.lock();
                inFlightKeys_.erase(key);
                cv_.notify_all();
                throw;
            }

            lock.lock();
            store_[key] = Entry{loaded, chrono::steady_clock::now() + ttl};
            inFlightKeys_.erase(key);
            cv_.notify_all();
            return loaded;
        }
    }
};
```



### [Topic 28] Interview Patterns & When to Apply

Two Classic Caching Failures to Call Out Proactively: Whenever you add a cache in a system design interview, state which data is cached, key design + TTL + invalidation/eviction policy, and how you prevent stampedes/penetration/avalanches.

### [Topic 28] Tradeoffs

Caching ChoiceBenefitRisk / CostLong TTLsHigher cache hit ratio, lower DB loadStale data served longer if write invalidation is missedShort TTLs + JitterFresher data & spreads expirationsMore cache misses and origin loadCaching EverythingHigh hit rate on hot itemsPollutes cache memory with cold long-tail keys, evicting hot ones6. Interview Follow-Ups & Q&AQ: Why is cache invalidation famously hard in distributed systems?A: Under concurrent writes and reads, a cache update or delete can race with a stale DB read (DB read sees old value -> cache invalidation happens -> stale DB reader writes old value into cache), or a network drop can cause a missed invalidation—requiring TTL safety nets, versioned keys, or CDC/outbox-driven invalidation.Q: How does Cache Penetration differ from a Cache Stampede?A: Penetration is repeated misses for keys that do not exist in the backing store; a stampede is a burst of concurrent misses for a hot existing key (often upon expiration).

## Supplemental Guide 29 — Caching Strategies (Cache-Aside, Read-Through, Write-Through, Write-Behind & Refresh-Ahead)

* **Category:** Caching Fundamentals
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Lazy Loading, Write Invalidation, Dual-Write Races, Write-Back / Write-Behind Durability

---

### [Topic 29] 1. Detailed Explanation

Choosing a caching strategy defines **who coordinates reads and writes** between the application, cache, and database—and what happens on misses, updates, and failures:

1. **Cache-Aside (Lazy Loading):**
   * **Read:** App checks cache $\to$ on miss, reads DB $\to$ populates cache $\to$ returns value.
   * **Write:** App writes DB $\to$ invalidates (deletes) or updates cache key.
   * **Pros:** Only requested data is cached; resilient if cache goes down (app falls back to DB). **Cons:** First read is a miss; potential race conditions on concurrent writes/reads.
2. **Read-Through:**
   * Application treats the **cache/data-access layer** as the primary read source; on a miss, the cache itself fetches from the DB, populates itself, and returns the value to the app. Simplifies app read code and can coalesce misses centrally.
3. **Write-Through:**
   * Application writes through the cache synchronously: cache writes to DB and updates cache before returning success. Keeps cache and DB aligned on writes, at the cost of **higher write latency** (two synchronous writes) and caching keys that might never be read.
4. **Write-Behind (Write-Back):**
   * Application writes to cache and returns immediately; cache asynchronously batches/flushes writes to the DB in the background. Delivers **ultra-fast writes and write coalescing/batching**, but **risks data loss** if the cache node crashes before flushing to durable disk.

---

### [Topic 29] 2. Example with Walkthrough

#### Scenario: Updating a User Profile (`Cache-Aside` with Delete-After-DB-Write)
1. **Read (`GET /users/10`):** App checks `user:10` in Redis. If hit, return in `1 ms`. If miss, query DB, `SET user:10 <json> EX 300` (with jitter), and return.
2. **Write (`PUT /users/10`):**
   * **Prefer `DELETE user:10` over `SET user:10 <new_val>`** after committing to DB: deleting avoids overwriting with stale values from out-of-order writes and lets the next read load a clean snapshot from DB.
   * To reduce race windows between DB commit and cache delete, use short TTLs + transactional outbox/CDC invalidation where strict consistency matters.

---

### [Topic 29] Interview Patterns & When to Apply
* **Default Read/Write Pattern:** Use **Cache-Aside** for most read-heavy application workloads because it keeps application control explicit and degrades gracefully if the cache is unavailable.
* **Write-Heavy / Coalesced Counters or Telemetry:** Consider **Write-Behind** only when temporary loss of recent un-flushed writes is acceptable (e.g., view counts, analytics buffers, non-financial metrics).

---

### [Topic 29] Tradeoffs
| Strategy | Read Miss Behavior | Write Path & Latency | Consistency & Durability Risk |
| :--- | :--- | :--- | :--- |
| **Cache-Aside** | App loads from DB & fills cache | App writes DB + invalidates/updates cache | Possible stale read on race/missed invalidation; durable in DB |
| **Read-Through** | Cache provider loads from DB & fills | Typically paired with write-through or DB write | Clean app reads; extra cache-layer complexity |
| **Write-Through** | Cache loads from DB & fills | Sync write to cache + DB (slower writes) | Strong cache-DB alignment; may cache un-read writes |
| **Write-Behind** | Cache loads from DB & fills | Fast write to cache; async flush to DB | **Data loss risk** if cache crashes before DB flush |

---

### [Topic 29] Interview Follow-Ups & Q&A
1. **Q: Why is *invalidating* (`DEL`) the cache key generally safer than *updating* (`SET`) it during a write in Cache-Aside?**
   * **A:** If two concurrent writes `W1` (old) and `W2` (new) commit to DB in order `W1 -> W2` but their cache `SET` calls arrive in reverse order `W2 -> W1`, the cache ends up holding stale value `W1`; deleting the key forces the next read to fetch the latest committed DB row.
2. **Q: What happens if a `Write-Through` or `Cache-Aside` write succeeds in the DB, but the `DEL` to Redis fails?**
   * **A:** If the key had a long TTL, stale data could linger; pairing `DEL` with a **bounded TTL**, **retry with backoff**, or **CDC/outbox event invalidation** ensures eventual convergence.

## Supplemental Guide 30 — Cache Eviction Policies (LRU, LFU, FIFO, TTL & W-TinyLFU)

* **Category:** Caching Fundamentals
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Bounded Cache Memory, Temporal vs Frequency Locality, Scan Resistance, `O(1)` Eviction Data Structures

---

### [Topic 30] 1. Detailed Explanation

Because cache memory is finite, when a cache reaches capacity (`maxmemory`) and a new or larger item is inserted, an **eviction policy** chooses which existing entry to remove:

1. **LRU (Least Recently Used):** Evicts the item that has **not been accessed for the longest time**. Great for strong **temporal locality** (recently accessed items are likely to be accessed again soon), but vulnerable to **sequential scan pollution** (a one-time scan of `100,000` cold keys flushes out genuinely hot keys).
2. **LFU (Least Frequently Used):** Evicts the item with the **lowest access count** (often decayed over time via sliding windows/aging so yesterday's viral hit doesn't stay pinned forever). Great for **skewed popularity / frequency locality**, but slow to adapt when trends shift abruptly.
3. **FIFO (First-In, First-Out):** Evicts the oldest-inserted item regardless of access recency or frequency. Simple queue order, but often evicts popular long-lived items while keeping unused newly inserted ones.
4. **TTL / Expiration-Driven (`volatile-lru` / `allkeys-lru`):** Removes expired keys first (lazy on access + active periodic sampling), then falls back to LRU/LFU when memory is full.

---

### [Topic 30] 2. Example with Walkthrough

#### Scenario: Why `O(1)` LRU Combines a Hash Map + Doubly Linked List
To achieve **$O(1)$ `get(key)`** and **$O(1)$ `put(key, val)` with eviction**:
* **Hash Map (`unordered_map<Key, ListIter>`)** gives $O(1)$ lookup of any key's node.
* **Doubly Linked List** maintains recency order—**front = most recently used**, **back = least recently used**—so moving a hit to the front or popping the back tail takes $O(1)$ pointer updates.
* **Scan / Hot-Key Case:** If `A` is read every second and `B..Z` are read once during a batch export, `A` stays near the front under LRU, whereas a full-table scan of `1,000,000` cold rows would evict `A` unless protected (e.g., via LFU/admission filtering or scan-bypassing).

---

### [Topic 30] 3. C++ Example: `O(1)` LRU Cache Implementation

```cpp
#include <cstddef>
#include <list>
#include <optional>
#include <unordered_map>
#include <utility>
using namespace std;

template <typename Key, typename Value>
class LruCache {
private:
    size_t capacity_;
    list<pair<Key, Value>> items_; // Front = MRU, Back = LRU
    unordered_map<Key, typename list<pair<Key, Value>>::iterator> index_;

public:
    explicit LruCache(size_t capacity) : capacity_(capacity) {}

    optional<Value> get(const Key& key) {
        auto it = index_.find(key);
        if (it == index_.end()) {
            return nullopt;
        }
        items_.splice(items_.begin(), items_, it->second);
        return it->second->second;
    }

    void put(const Key& key, const Value& value) {
        if (capacity_ == 0) return;

        auto it = index_.find(key);
        if (it != index_.end()) {
            it->second->second = value;
            items_.splice(items_.begin(), items_, it->second);
            return;
        }

        if (items_.size() == capacity_) {
            const Key& evictKey = items_.back().first;
            index_.erase(evictKey);
            items_.pop_back();
        }

        items_.emplace_front(key, value);
        index_[key] = items_.begin();
    }
};
```



### [Topic 30] Interview Patterns & When to Apply

Default Eviction Policy: State LRU (with TTLs) as your baseline when recency drives access, and switch to LFU (with frequency decay) when access follows a heavy-tailed / Zipfian popularity distribution (e.g., trending videos, top catalog SKUs).

### [Topic 30] Tradeoffs

PolicyBest Workload PatternMain WeaknessLRUStrong recency / temporal locality (sessions, recent feeds)Susceptible to scan pollution if a bulk read touches many cold keysLFUStable skewed popularity (top songs/products/endpoints)Old popular items can linger if counts aren't decayed; slow on sudden shiftsFIFOSimple streaming / short-lived bounded buffersIgnores access patterns; can evict hot items6. Interview Follow-Ups & Q&AQ: How do distributed caches like Redis implement LRU/LFU at scale without maintaining a global linked list across millions of keys?A: Instead of exact global pointer lists (which add memory overhead and lock contention), Redis uses approximate LRU/LFU by sampling a small random set of keys (maxmemory-samples, e.g., 5 or 10) and evicting the best candidate among the sample—achieving near-identical hit rates with minimal memory and CPU overhead.Q: What is frequency aging / decay in LFU, and why is it necessary?A: Without decay, a key that got 10,000,000 hits during a one-day spike keeps an enormous counter forever and blocks newer popular keys from being retained; periodically halving or decaying counters (like Redis LFU lfu-decay-time) lets popularity adapt over time.

## Supplemental Guide 57 — Read-Through vs. Write-Through Cache

* **Category:** System Design Tradeoffs
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Cache-Aside, Write-Behind, Cache Miss Loading, Write Amplification & Consistency

---

### [Topic 57] 1. Detailed Explanation

* **Read-Through Cache:** On a cache miss, the **cache layer itself** (or an inline cache library/proxy) fetches the missing data from the underlying database, stores it in the cache, and returns it to the caller—hiding DB-loading logic from application code.
* **Write-Through Cache:** Writes go **synchronously through the cache layer**, which updates the underlying database (and/or cache entry) before returning success to the caller—keeping cached data aligned with DB writes at the cost of extra write latency.

*(Note: They are **orthogonal**—you can use read-through without write-through, or combine both when using a unified cache/data provider.)*

---

### [Topic 57] 2. Example with Walkthrough

#### Scenario: Product Catalog Service Using Read-Through + Write-Through
1. **Read (`GET /catalog/sku_10`):** Caller asks Cache/Data Layer for `sku_10`. Cache misses, loads `sku_10` from DB, caches it (`TTL = 10m`), and returns it.
2. **Write (`PUT /catalog/sku_10`):** Caller writes updated price to Cache/Data Layer; layer synchronously writes to DB and updates/invalidates `sku_10` in cache before acknowledging `200 OK`.

---

### [Topic 57] Interview Patterns & When to Apply
* **Clarify Terminology in Interviews:** Many engineers casually say "write-through" when they mean "write DB then update/invalidate cache in app code" (**Cache-Aside**). Be crisp: **Read-Through** means the cache/data layer loads on miss; **Write-Through** means writes synchronously pass through the cache to update the DB before completing.

---

### [Topic 57] Tradeoffs
| Pattern | Benefit | Tradeoff / Cost |
| :--- | :--- | :--- |
| **Read-Through** | Centralizes miss-loading & stampede coalescing logic away from callers | Extra integration/adapter layer; every miss still pays DB round-trip latency |
| **Write-Through** | Cache stays warm & consistent with DB writes synchronously | Slower write path (cache + DB synchronous write); may cache never-read keys |
| **Cache-Aside (Comparison)** | Simple & explicit; works even if cache is bypassed/down on a key | Callers manage read-miss fill & write invalidation; race windows require care |

---

### [Topic 57] Interview Follow-Ups & Q&A
1. **Q: What happens if a `Write-Through` cache updates the DB successfully, but fails to update/invalidate the cache entry?**
   * **A:** The cache could retain a stale entry until TTL/eviction unless the failure is handled (e.g., invalidating/evicting on error, bounding with a TTL, or treating cache error as a write failure/alert).
<!-- HLD_SUPPLEMENTAL_GUIDES_END -->

<!-- HLD_CODE_TAB -->

# C++ Thread-Safe O(1) LRU Cache & O(1) LFU Cache with TTL Expiration — SDE2 LLD Implementation

We'll implement both an **$O(1)$ Thread-Safe LRU Cache (with per-entry TTL + jitter)** and an **$O(1)$ LFU Cache** in C++17 using STL containers (`std::list` + `std::unordered_map`).

---

## 1. Design

```text
TtlLruCache<K, V> (mutex)
 ├── orderList: std::list<Entry expiresAtMs} value, {key,> (front = MRU, back = LRU)
 ├── indexMap:  std::unordered_map<K, std::list<Entry>::iterator>
 ├── get(key, nowMs) -> lazy expiry check -> splice to front in O(1)
 └── put(key, val, ttlMs, nowMs) -> update/insert at front; evict back() if at capacity

LfuCache<K, V>
 ├── keyMap:  key -> {value, freq, listIter}
 ├── freqMap: freq -> std::list<K> (front = MRU within same freq, back = LRU victim)
 └── minFreq: tracks lowest non-empty frequency bucket in O(1)
```

---

## 2. Complete C++17 Code (`lru_lfu_caches.cpp`)

```cpp
#include <iostream>
#include <list>
#include <mutex>
#include <optional>
#include <stdexcept>
#include <string>
#include <unordered_map>

using namespace std;

// ============================================================
// 1. Thread-Safe O(1) LRU Cache with TTL Expiration
// ============================================================

template <typename K, typename V>
class TtlLruCache {
private:
    struct Node {
        K key;
        V value;
        long long expiresAtMs;
    };

    size_t capacity;
    mutable mutex mtx;
    list<Node> lruList; // Front = Most Recently Used, Back = Least Recently Used
    unordered_map<K, typename list<Node>::iterator> lookup;

public:
    explicit TtlLruCache(size_t cap) : capacity(cap) {
        if (capacity == 0) throw invalid_argument("Capacity must be > 0");
    }

    optional<V> get(const K& key, long long nowMs) {
        lock_guard<mutex> lk(mtx);
        auto it = lookup.find(key);
        if (it == lookup.end()) {
            return nullopt;
        }

        // Lazy TTL check
        if (nowMs >= it->second->expiresAtMs) {
            lruList.erase(it->second);
            lookup.erase(it);
            return nullopt;
        }

        // Move accessed node to MRU front in O(1)
        lruList.splice(lruList.begin(), lruList, it->second);
        return it->second->value;
    }

    void put(const K& key, const V& value, long long ttlMs, long long nowMs) {
        lock_guard<mutex> lk(mtx);
        long long expiry = nowMs + ttlMs;

        auto it = lookup.find(key);
        if (it != lookup.end()) {
            it->second->value = value;
            it->second->expiresAtMs = expiry;
            lruList.splice(lruList.begin(), lruList, it->second);
            return;
        }

        if (lookup.size() >= capacity) {
            // Evict least recently used item at back()
            const K& victimKey = lruList.back().key;
            lookup.erase(victimKey);
            lruList.pop_back();
        }

        lruList.push_front(Node{key, value, expiry});
        lookup[key] = lruList.begin();
    }

    bool invalidate(const K& key) {
        lock_guard<mutex> lk(mtx);
        auto it = lookup.find(key);
        if (it == lookup.end()) return false;
        lruList.erase(it->second);
        lookup.erase(it);
        return true;
    }

    size_t size() const {
        lock_guard<mutex> lk(mtx);
        return lookup.size();
    }
};

// ============================================================
// 2. O(1) LFU Cache (Least Frequently Used + LRU Tie-Breaker)
// ============================================================

template <typename K, typename V>
class LfuCache {
private:
    struct Entry {
        V value;
        int freq;
        typename list<K>::iterator listIt;
    };

    size_t capacity;
    int minFreq = 0;
    unordered_map<K, Entry> keyTable;
    unordered_map<int, list<K>> freqBuckets;

    void touch(const K& key, Entry& entry) {
        int oldFreq = entry.freq;
        freqBuckets[oldFreq].erase(entry.listIt);
        if (freqBuckets[oldFreq].empty()) {
            freqBuckets.erase(oldFreq);
            if (minFreq == oldFreq) {
                minFreq = oldFreq + 1;
            }
        }
        entry.freq = oldFreq + 1;
        freqBuckets[entry.freq].push_front(key);
        entry.listIt = freqBuckets[entry.freq].begin();
    }

public:
    explicit LfuCache(size_t cap) : capacity(cap) {
        if (capacity == 0) throw invalid_argument("Capacity must be > 0");
    }

    optional<V> get(const K& key) {
        auto it = keyTable.find(key);
        if (it == keyTable.end()) return nullopt;
        touch(key, it->second);
        return it->second.value;
    }

    void put(const K& key, const V& value) {
        auto it = keyTable.find(key);
        if (it != keyTable.end()) {
            it->second.value = value;
            touch(key, it->second);
            return;
        }

        if (keyTable.size() >= capacity) {
            // Evict LRU key from the lowest frequency bucket
            K victimKey = freqBuckets[minFreq].back();
            freqBuckets[minFreq].pop_back();
            if (freqBuckets[minFreq].empty()) {
                freqBuckets.erase(minFreq);
            }
            keyTable.erase(victimKey);
        }

        minFreq = 1;
        freqBuckets[1].push_front(key);
        keyTable[key] = Entry{value, 1, freqBuckets[1].begin()};
    }
};

int main() {
    // 1. TTL + LRU Cache Demo
    TtlLruCache<string, string> lru(2);
    lru.put("p:1", "Laptop", /*ttlMs=*/500, /*nowMs=*/1000);
    lru.put("p:2", "Mouse",  /*ttlMs=*/500, /*nowMs=*/1050);

    // Touch p:1 so p:2 becomes LRU victim
    cout << "LRU get p:1 at t=1100: " << lru.get("p:1", 1100).value_or("MISS") << "\n";
    lru.put("p:3", "Keyboard", /*ttlMs=*/500, /*nowMs=*/1150); // Evicts p:2
    cout << "LRU get p:2 (evicted): " << lru.get("p:2", 1160).value_or("MISS") << "\n";
    cout << "LRU get p:1 after TTL (t=1600): " << lru.get("p:1", 1600).value_or("EXPIRED") << "\n\n";

    // 2. O(1) LFU Cache Demo
    LfuCache<string, int> lfu(2);
    lfu.put("hot_item", 100);
    lfu.get("hot_item"); // freq = 2
    lfu.get("hot_item"); // freq = 3
    lfu.put("one_hit_scan", 200); // freq = 1

    // Inserting a 3rd item evicts "one_hit_scan" (freq=1), preserving "hot_item" (freq=3)!
    lfu.put("new_item", 300);
    cout << "LFU get hot_item: " << (lfu.get("hot_item").has_value() ? "HIT" : "MISS") << "\n";
    cout << "LFU get one_hit_scan: " << (lfu.get("one_hit_scan").has_value() ? "HIT" : "EVICTED") << "\n";
    return 0;
}
```

---

## 3. Compile and Run

```bash
g++ -std=c++17 -pthread lru_lfu_caches.cpp -o lru_lfu_caches
./lru_lfu_caches
```

---

## 4. Key C++ & SDE2 Walkthrough

- **Zero-Allocation $O(1)$ Reordering (`std::list::splice`):** Moving an existing node to the MRU front via `splice()` relinks list pointers in $O(1)$ without allocating/freeing nodes or invalidating existing iterators stored in `lookup`.
- **Scan Resistance in LFU:** Even though `"one_hit_scan"` was inserted more recently than `"hot_item"`, LFU evicts `"one_hit_scan"` (`freq=1`) rather than `"hot_item"` (`freq=3`).
Topic 22: Distributed Caching & Cache Failure Modes (Stampede, Penetration, Avalanche)
