---
title: "Q13: Least Recently Used (LRU) Cache"
order: 2113
difficulty: Medium
tags: [lld, cpp, lru-cache, doubly-linked-list, hashmap, concurrency, ttl]
subsection: "LLD - Data Structures and Storage"
---

# Q13: Least Recently Used (LRU) Cache

An **LRU Cache** achieves **$O(1)$** average `get` and `put` by combining a **HashMap** (`key -> list iterator / node`) for direct lookup with a **Doubly Linked List** (`MRU` at front, `LRU` at back) for $O(1)$ promotion and eviction, guarded by a `std::mutex` for thread safety.

---

## Part 1: Problem Framing & Design Kickoff

### 1. Problem Statement
Design an in-memory cache with fixed capacity supporting $O(1)$ get (key) and put (key, value) operations, evicting the least recently accessed item when full.

### 2. Basic Requirements
1. Construct with a positive `capacity` (throw `invalid_argument` if `capacity <= 0`).
2. `get(key)` returns the value if present and promotes the entry to Most Recently Used (`MRU`); otherwise indicates a miss.
3. `put(key, value)` updates an existing key in-place and promotes it to `MRU`, or inserts a new key at `MRU`—evicting the Least Recently Used (`LRU`) entry if at capacity.
4. Ensure thread safety across concurrent threads via mutex synchronization.
5. Support optional TTL (Time-To-Live) expiration and byte-weighted capacity as follow-up extensions.

### 3. Suggested Classes

| Class | Responsibility |
| :--- | :--- |
| `CacheEntry<K, V>` | Stores `key`, `value`, and optional `expiryTimeSec` |
| `LruCache<K, V>` | Combines `std::list<CacheEntry<K, V>>` + `unordered_map<K, iterator>` + `mutable mutex` |

### 4. Concepts from Your Roadmap
- **Doubly Linked List + HashMap:** HashMap gives $O(1)$ node lookup; doubly linked list gives $O(1)$ splice-to-front and tail eviction.
- **Concurrency & Mutexes:** `std::lock_guard<std::mutex>` ensures atomic promotion, insertion, and eviction.

### 5. Your First Task (Before Coding)
1. Why use a doubly linked list (`std::list`) instead of a singly linked list or vector for recency order?
2. When `put(k, v)` updates an *existing* key, why must we move it to the front even if `capacity` isn't full?
3. If `capacity == 1`, what happens on `put(1, 10)` followed by `put(2, 20)`?
4. Why guard both `get()` and `put()` with a lock?

---

## Part 2: Architecture & Complete C++17 Implementation

### 1. Data Structure Wiring

```text
HashMap<K, list<Entry>::iterator>
  └── key ──► [MRU] <-> [Node B] <-> [LRU]   (std::list)
                                         └── evicted when size() > capacity
```

### 2. Complete C++17 Implementation

```cpp
#include <iostream>
#include <list>
#include <mutex>
#include <optional>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <utility>

using namespace std;

template <typename K, typename V>
class LruCache {
private:
    struct Entry {
        K key;
        V value;
    };

    using ListIt = typename list<Entry>::iterator;

    size_t capacity;
    list<Entry> recencyList; // front = MRU, back = LRU
    unordered_map<K, ListIt> indexMap;
    mutable mutex cacheMutex;

public:
    explicit LruCache(size_t cap) : capacity(cap) {
        if (capacity == 0) {
            throw invalid_argument("LruCache capacity must be greater than 0.");
        }
    }

    optional<V> get(const K& key) {
        lock_guard<mutex> lk(cacheMutex);
        auto it = indexMap.find(key);
        if (it == indexMap.end()) {
            return nullopt;
        }
        recencyList.splice(recencyList.begin(), recencyList, it->second);
        return it->second->value;
    }

    void put(const K& key, const V& value) {
        lock_guard<mutex> lk(cacheMutex);
        auto it = indexMap.find(key);
        if (it != indexMap.end()) {
            it->second->value = value;
            recencyList.splice(recencyList.begin(), recencyList, it->second);
            return;
        }

        if (recencyList.size() >= capacity) {
            const Entry& lruEntry = recencyList.back();
            indexMap.erase(lruEntry.key);
            recencyList.pop_back();
        }

        recencyList.push_front(Entry{key, value});
        indexMap[key] = recencyList.begin();
    }

    size_t size() const {
        lock_guard<mutex> lk(cacheMutex);
        return recencyList.size();
    }
};

// ---------- Demo ----------

int main() {
    LruCache<string, int> cache(2);
    cache.put("A", 1);
    cache.put("B", 2);
    cout << "get(A): " << *cache.get("A") << "\n"; // A becomes MRU, B is LRU
    cache.put("C", 3);                               // Evicts B
    cout << "get(B) present? " << (cache.get("B").has_value() ? "yes" : "no") << "\n";
    cout << "get(C): " << *cache.get("C") << "\n";
    return 0;
}
```

**Output:**
```text
get(A): 1
get(B) present? no
get(C): 3
```

---

## Part 3: Detailed Code Walkthrough & Pattern Analysis

### 1. `std::list::splice` + `unordered_map` Iterator Stability
`std::list::splice(recencyList.begin(), recencyList, it->second)` moves an existing node to the front in **$O(1)$** time without allocating or invalidating iterators stored in `indexMap`.

### 2. Complexity Table
- `get(key)`: **$O(1)$** average time, **$O(1)$** extra per-op space.
- `put(key, value)`: **$O(1)$** average time; total cache space is **$O(C)$** where $C$ is capacity.

---

## Part 4: Revision Strategy & Interview Tips
- **Draw the Front/Back Convention:** State clearly that front = Most Recently Used and back = Least Recently Used before writing code.
- **Mention `std::list` Iterator Guarantees:** Note why `std::list` iterators remain valid across insertions/erasures of other nodes.

---

## Part 5: Important Follow-Up Questions (With Complete C++ Code to Add)

### Follow-Up 1: How do you add TTL (Time-To-Live) key expiration alongside LRU eviction?
**Answer:** Store `expiryTimeSec` on each entry (and optionally a min-heap of `(expiryTimeSec, key)`), checking `nowSec >= entry.expiryTimeSec` on `get`/`put` to lazily evict expired entries.
```cpp
struct TtlEntry {
    string key;
    int value;
    long long expirySec;
};
```

### Follow-Up 2: How do you support high concurrency reads and writes?
**Answer:** Use striped/sharded `LruCache` partitions (`hash(key) % numShards`, each with its own mutex) or a `std::shared_mutex` where read-heavy workloads avoid global contention.

### Follow-Up 3: How do you handle variable memory-weighted capacity instead of key count?
**Answer:** Track `currentBytes` and `maxBytes` (with per-entry `byteSize`), evicting from the back while `currentBytes + newBytes > maxBytes`.

### Follow-Up 4: How do you support `peek(key)` without altering recency order?
**Answer:** Look up `key` in `indexMap` and return `it->second->value` without calling `splice()`.

### Follow-Up 5: How do you expose cache hit/miss metrics?
**Answer:** Maintain `atomic<size_t> hits` and `atomic<size_t> misses` incremented inside `get()`.

### Follow-Up 6: What if a single item's byte weight exceeds `maxBytes` in a byte-weighted cache?
**Answer:** Reject or skip caching entries larger than `maxBytes` rather than evicting the entire cache and leaving an oversized item.

### Follow-Up 7: How do you clear all keys cleanly?
**Answer:** Under `cacheMutex`, call `indexMap.clear()` and `recencyList.clear()`.

### Follow-Up 8: How do you prevent race conditions between `recencyList.back()` and `indexMap.erase()`?
**Answer:** Copy/read `lruEntry.key` before calling `recencyList.pop_back()` so no dangling reference is passed to `indexMap.erase()`.

## Additional Design Note: Separate Policy from Storage

Keep the core LRU invariant explicit: the list front is most recently used, the back is least recently used, and each map entry points to its list node. If the requirements later need LFU or another eviction rule, isolate that behavior behind a policy boundary instead of adding conditionals throughout `get()` and `put()`. TTL expiration is a separate concern from recency and needs a defined cleanup strategy.
