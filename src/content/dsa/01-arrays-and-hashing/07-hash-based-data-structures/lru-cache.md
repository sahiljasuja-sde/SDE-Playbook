---
title: LRU Cache
order: 61
subsection: Hash-Based Data Structures
difficulty: Medium
leetcode: https://leetcode.com/problems/lru-cache/
tags: [dsa, cpp, hashing, doubly-linked-list, design]
---

# LeetCode 146 — LRU Cache

**LeetCode:** [LRU Cache](https://leetcode.com/problems/lru-cache/)

## Problem

Design a data structure following **Least Recently Used (LRU)** cache eviction with positive `capacity`:
- `int get(int key)`: Return the value of `key` if present (and mark it most recently used), otherwise return `-1`.
- `void put(int key, int value)`: Update `value` if `key` exists, or insert `{key, value}`. If the cache exceeds `capacity`, evict the **least recently used** key. Both operations must run in **$O(1)$ average time**.

**Example:**
```text
Input:  LRUCache(2), put(1, 1), put(2, 2), get(1), put(3, 3), get(2)
Output: 1, -1
Explanation: get(1) promotes key 1; put(3, 3) evicts LRU key 2, so get(2) returns -1.
```

---

## Optimal Approach: `unordered_map` + `std::list` with $O(1)$ `splice` Promotion

### 1. Core Intuition

- `std::list<pair<int, int>> dll` maintains `{key, value}` entries ordered from **Most Recently Used (`front`)** to **Least Recently Used (`back`)**.
- `unordered_map<int, list<pair<int, int>>::iterator> cache` maps each active `key` directly to its list iterator in $O(1)$ average time.
- **`dll.splice(dll.begin(), dll, it)`** relinks an existing list node to the front in **$O(1)$ pointer swaps** without allocating/freeing memory or invalidating `it`!

### 2. Optimal C++ Solution

```cpp
#include <list>
#include <unordered_map>
#include <utility>
using namespace std;

class LRUCache {
    int cap;
    list<pair<int, int>> dll;  // Front = MRU, Back = LRU
    unordered_map<int, list<pair<int, int>>::iterator> cache;

public:
    LRUCache(int capacity) : cap(capacity) {
        cache.reserve(capacity);
    }

    int get(int key) {
        auto it = cache.find(key);
        if (it == cache.end()) return -1;

        dll.splice(dll.begin(), dll, it->second);
        return it->second->second;
    }

    void put(int key, int value) {
        auto it = cache.find(key);
        if (it != cache.end()) {
            it->second->second = value;
            dll.splice(dll.begin(), dll, it->second);
            return;
        }

        if (static_cast<int>(dll.size()) == cap) {
            int lruKey = dll.back().first;
            dll.pop_back();
            cache.erase(lruKey);
        }

        dll.emplace_front(key, value);
        cache[key] = dll.begin();
    }
};
```

### 3. Detailed Dry Run

**`cap = 2`:**
- `put(1, 1)`: `dll = [(1, 1)]`, `cache = {1: it1}`.
- `put(2, 2)`: `dll = [(2, 2), (1, 1)]`, `cache = {1: it1, 2: it2}`.
- `get(1)`: `splice` moves `(1, 1)` to front $\rightarrow$ `dll = [(1, 1), (2, 2)]`, returns `1`.
- `put(3, 3)`: `dll.size() == 2 == cap` $\rightarrow$ evict `dll.back()` (`key = 2`), insert `(3, 3)` at front $\rightarrow$ `dll = [(3, 3), (1, 1)]`.
- `get(2)`: not in `cache` $\rightarrow$ returns `-1`.

### 4. Why This Works

Storing `{key, value}` inside `dll` nodes allows `put` to look up `dll.back().first` in $O(1)$ during eviction so the corresponding key can be erased from `cache` without a reverse scan.

### 5. Important Edge Cases

- **Updating an existing key when cache is full:** `it != cache.end()` updates and promotes the existing node *before* checking `dll.size() == cap`, avoiding false eviction.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(1)$ average | Hash map lookup plus $O(1)$ doubly-linked-list `splice` / `pop_back`. |
| **Space** | $O(\text{capacity})$ | Holds at most `capacity` entries across `dll` and `cache`. |

> **Interview Pattern:** Hash Map + Doubly Linked List (`std::list::splice`). Always store `{key, val}` in the list node so tail eviction knows which key to erase from the hash map.
