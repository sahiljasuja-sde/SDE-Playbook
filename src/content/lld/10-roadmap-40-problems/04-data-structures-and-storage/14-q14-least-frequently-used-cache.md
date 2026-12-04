---
title: "Q14: Least Frequently Used (LFU) Cache"
order: 2114
difficulty: Hard
tags: [lld, cpp, lfu-cache, doubly-linked-list, hashmap, data-structures]
subsection: "LLD - Data Structures and Storage"
---

# Q14: Least Frequently Used (LFU) Cache

An **LFU Cache** achieves **$O(1)$** average `get` and `put` by maintaining:
1. `key -> Node` (`unordered_map`),
2. `freq -> Doubly Linked List` (`unordered_map<int, list<Node>>`, ordered by recency within that frequency), and
3. `minFreq` (`int`) tracking the current lowest non-empty frequency bucket for **$O(1)$** eviction with LRU tie-breaking.

---

## Part 1: Problem Framing & Design Kickoff

### 1. Problem Statement
Design an LFU cache supporting $O(1)$ time complexity for both get and put operations. When full, evict the key with minimum access frequency (breaking ties via LRU).

### 2. Basic Requirements
1. Construct with positive `capacity`.
2. `get(key)` increments that key's `freq` from `f` to `f + 1`, moves it to the `f + 1` list (at MRU), updates `minFreq` if the `f` list becomes empty and `f == minFreq`, and returns the value.
3. `put(key, value)` updates value and increments frequency if `key` exists; otherwise, if full, evicts the least-recently-used key in the `minFreq` list and inserts `(key, value, freq = 1)` with `minFreq = 1`.

### 3. Suggested Classes

| Class | Responsibility |
| :--- | :--- |
| `LfuNode<K, V>` | Holds `key`, `value`, and `freq` |
| `LfuCache<K, V>` | Maintains `keyToIter`, `freqToList`, `minFreq`, and `capacity` for $O(1)$ operations |

### 4. Concepts from Your Roadmap
- **Frequency HashMaps + Doubly Linked List:** Maps each frequency bucket to a recency-ordered list so frequency bumps and LRU tie-breaks both take $O(1)$.
- **`minFreq` Tracking:** Avoids scanning all frequencies on eviction.

### 5. Your First Task (Before Coding)
1. When a key's frequency increases from `f` to `f + 1`, why do we remove it from list `f` and push it to the front of list `f + 1`?
2. When does `minFreq` increment by `1` during `get()` or `put()` on an existing key?
3. When inserting a brand-new key (after evicting if full), what is its initial frequency and what becomes `minFreq`?
4. Why is a doubly linked list per frequency bucket needed instead of just a counter?

---

## Part 2: Architecture & Complete C++17 Implementation

### 1. Bucketed Frequency Structure

```text
minFreq = 1
freqToList[1]: [MRU freq=1] <-> [LRU freq=1]  <-- evicted first on overflow
freqToList[2]: [MRU freq=2] <-> [LRU freq=2]
keyToIter[k] -> points directly to (freq, list_iterator) for O(1) touch/erase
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

using namespace std;

template <typename K, typename V>
class LfuCache {
private:
    struct Node {
        K key;
        V value;
        int freq;
    };

    using BucketList = list<Node>;
    using BucketIt = typename BucketList::iterator;

    struct Locator {
        int freq;
        BucketIt it;
    };

    size_t capacity;
    int minFreq = 0;
    unordered_map<int, BucketList> freqBuckets;
    unordered_map<K, Locator> keyMap;
    mutable mutex cacheMutex;

    void touchNode(const K& key) {
        auto mapIt = keyMap.find(key);
        if (mapIt == keyMap.end()) return;

        int oldFreq = mapIt->second.freq;
        BucketIt nodeIt = mapIt->second.it;

        Node updated = *nodeIt;
        updated.freq = oldFreq + 1;

        auto& oldBucket = freqBuckets[oldFreq];
        oldBucket.erase(nodeIt);
        if (oldBucket.empty()) {
            freqBuckets.erase(oldFreq);
            if (minFreq == oldFreq) {
                minFreq = oldFreq + 1;
            }
        }

        auto& newBucket = freqBuckets[updated.freq];
        newBucket.push_front(updated);
        keyMap[key] = Locator{updated.freq, newBucket.begin()};
    }

public:
    explicit LfuCache(size_t cap) : capacity(cap) {
        if (capacity == 0) {
            throw invalid_argument("LfuCache capacity must be greater than 0.");
        }
    }

    optional<V> get(const K& key) {
        lock_guard<mutex> lk(cacheMutex);
        auto it = keyMap.find(key);
        if (it == keyMap.end()) {
            return nullopt;
        }
        V val = it->second.it->value;
        touchNode(key);
        return val;
    }

    void put(const K& key, const V& value) {
        lock_guard<mutex> lk(cacheMutex);
        auto it = keyMap.find(key);
        if (it != keyMap.end()) {
            it->second.it->value = value;
            touchNode(key);
            return;
        }

        if (keyMap.size() >= capacity) {
            auto& minBucket = freqBuckets.at(minFreq);
            const Node& victim = minBucket.back();
            K victimKey = victim.key;
            minBucket.pop_back();
            if (minBucket.empty()) {
                freqBuckets.erase(minFreq);
            }
            keyMap.erase(victimKey);
        }

        minFreq = 1;
        auto& bucket1 = freqBuckets[1];
        bucket1.push_front(Node{key, value, 1});
        keyMap[key] = Locator{1, bucket1.begin()};
    }
};

// ---------- Demo ----------

int main() {
    LfuCache<string, int> cache(2);
    cache.put("A", 1); // A: freq=1
    cache.put("B", 2); // B: freq=1, minFreq=1
    cout << "get(A): " << *cache.get("A") << "\n"; // A: freq=2, B: freq=1, minFreq=1
    cache.put("C", 3); // Evicts B (lowest freq=1, LRU)
    cout << "get(B) present? " << (cache.get("B").has_value() ? "yes" : "no") << "\n";
    cout << "get(A): " << *cache.get("A") << "\n"; // A: freq=3
    cout << "get(C): " << *cache.get("C") << "\n"; // C: freq=2
    return 0;
}
```

**Output:**
```text
get(A): 1
get(B) present? no
get(A): 3
get(C): 2
```

---

## Part 3: Detailed Code Walkthrough & Pattern Analysis

### 1. Maintaining `minFreq` on Bucket Removal
When `oldBucket` becomes empty after removing a node at `oldFreq`, if `minFreq == oldFreq`, `minFreq` advances to `oldFreq + 1`. When a new key is inserted after eviction, `minFreq` resets to `1` because the new entry starts at frequency `1`.

### 2. Complexity Table
- `get(key)`: **$O(1)$** average time.
- `put(key, value)`: **$O(1)$** average time; space is **$O(C)$**.

---

## Part 4: Revision Strategy & Interview Tips
- **Trace Tie-Breaking Clearly:** Show that within each frequency bucket, `push_front` puts most-recent at front and `pop_back` evicts least-recent at back.
- **Guard Edge Cases:** Mention `capacity == 0` validation and cleaning up empty buckets in `freqBuckets`.

---

## Part 5: Important Follow-Up Questions (With Complete C++ Code to Add)

### Follow-Up 1: How do you ensure strictly $O(1)$ frequency bucket transfers when updating key access?
**Answer:** Store `Locator{freq, list_iterator}` in `keyMap`, erase from `freqBuckets[oldFreq]` via iterator in $O(1)$, and `push_front` into `freqBuckets[oldFreq + 1]` in $O(1)$.

### Follow-Up 2: How do you prevent old high-frequency keys from permanently bloating the cache?
**Answer:** Periodically decay/halve frequencies (`freq = max(1, freq / 2)`) and rebuild buckets/recompute `minFreq` during a maintenance window.

### Follow-Up 3: How do you make the eviction strategy pluggable (LRU vs. LFU)?
**Answer:** Define an `EvictionPolicy<K, V>` interface (`onAccess`, `onInsert`, `evictKey`) and inject `LruPolicy` or `LfuPolicy` into the cache wrapper.

### Follow-Up 4: Why copy `victim.key` before calling `minBucket.pop_back()`?
**Answer:** Popping from `minBucket` destroys the `Node` in-place, so copying `victim.key` first avoids reading freed memory when erasing from `keyMap`.

### Follow-Up 5: How do you support `size()` safely with a mutex?
**Answer:** Acquire `std::lock_guard<std::mutex>` and return `keyMap.size()`.

### Follow-Up 6: What happens if a key is updated via `put()` multiple times without `get()`?
**Answer:** `put()` calls `touchNode(key)` on existing keys too, incrementing its frequency and updating recency within the new frequency bucket.

### Follow-Up 7: How can `LfuCache` be sharded for higher concurrency?
**Answer:** Partition keys across $N$ independent `LfuCache` shards using `hash(key) % N`.

### Follow-Up 8: How do you handle `get()` on a missing key?
**Answer:** Return `std::nullopt` without altering `minFreq` or any bucket.
