---
title: LFU Cache
order: 62
subsection: Hash-Based Data Structures
difficulty: Hard
leetcode: https://leetcode.com/problems/lfu-cache/
tags: [dsa, cpp, hashing, doubly-linked-list, design]
---

# LeetCode 460 — LFU Cache

**LeetCode:** [LFU Cache](https://leetcode.com/problems/lfu-cache/)

## Problem

Design a **Least Frequently Used (LFU)** cache with `capacity`:
- `int get(int key)`: Return the value of `key` if present (incrementing its use count), else `-1`.
- `void put(int key, int value)`: Insert or update `key`. When full, evict the key with the **lowest use count**; on frequency ties, evict the **least recently used** key among them. Both `get` and `put` must run in **$O(1)$ average time**.

**Example:**
```text
Input:  LFUCache(2), put(1, 1), put(2, 2), get(1), put(3, 3), get(2), get(3)
Output: 1, -1, 3
Explanation: Key 1 has freq 2 while key 2 has freq 1, so put(3, 3) evicts key 2.
```

---

## Optimal Approach: Dual Hash Maps (`key -> Node` & `freq -> LRU List`) + `minFreq`

### 1. Core Intuition

Maintain three components:
1. `unordered_map<int, Node> keyTable`: maps `key -> {value, freq, listIterator}`.
2. `unordered_map<int, list<int>> freqLists`: maps each frequency `f` to a doubly linked list of keys with frequency `f` (ordered MRU at `front`, LRU at `back`).
3. `int minFreq`: tracks the smallest frequency currently present in the cache.

**Helper `touch(Node& node)` ($O(1)$):**
- Erase `node.iter` from `freqLists[node.freq]`.
- If `freqLists[node.freq]` becomes empty and `node.freq == minFreq`, increment `++minFreq`.
- Increment `++node.freq`, push `key` to `freqLists[node.freq].front()`, and update `node.iter = freqLists[node.freq].begin()`.

### 2. Optimal C++ Solution

```cpp
#include <list>
#include <unordered_map>
using namespace std;

class LFUCache {
    struct Node {
        int val;
        int freq;
        list<int>::iterator iter;
    };

    int cap;
    int minFreq = 0;
    unordered_map<int, Node> keyTable;
    unordered_map<int, list<int>> freqLists;

    void touch(int key, Node& node) {
        int oldFreq = node.freq;
        freqLists[oldFreq].erase(node.iter);
        if (freqLists[oldFreq].empty()) {
            freqLists.erase(oldFreq);
            if (minFreq == oldFreq) {
                ++minFreq;
            }
        }

        ++node.freq;
        freqLists[node.freq].push_front(key);
        node.iter = freqLists[node.freq].begin();
    }

public:
    LFUCache(int capacity) : cap(capacity) {
        keyTable.reserve(capacity);
    }

    int get(int key) {
        auto it = keyTable.find(key);
        if (it == keyTable.end()) return -1;

        touch(key, it->second);
        return it->second.val;
    }

    void put(int key, int value) {
        if (cap <= 0) return;

        auto it = keyTable.find(key);
        if (it != keyTable.end()) {
            it->second.val = value;
            touch(key, it->second);
            return;
        }

        if (static_cast<int>(keyTable.size()) == cap) {
            int evictKey = freqLists[minFreq].back();
            freqLists[minFreq].pop_back();
            if (freqLists[minFreq].empty()) {
                freqLists.erase(minFreq);
            }
            keyTable.erase(evictKey);
        }

        minFreq = 1;
        freqLists[1].push_front(key);
        keyTable[key] = Node{value, 1, freqLists[1].begin()};
    }
};
```

### 3. Detailed Dry Run

**`cap = 2`:**
- `put(1, 1)`: `freqLists[1] = [1]`, `minFreq = 1`.
- `put(2, 2)`: `freqLists[1] = [2, 1]`, `minFreq = 1`.
- `get(1)`: `touch(1)` moves `1` to `freqLists[2] = [1]`; `freqLists[1] = [2]`, `minFreq` stays `1`, returns `1`.
- `put(3, 3)`: full $\rightarrow$ evict `freqLists[minFreq=1].back()` = `2`; insert `3` at `freqLists[1] = [3]`, `minFreq = 1`.
- `get(2)` returns `-1`; `get(3)` promotes `3` to `freqLists[2] = [3, 1]` and returns `3`.

### 4. Why This Works

`minFreq` only ever increases by `+1` during `touch` (when the sole element at `minFreq` is accessed) or resets to `1` on a brand-new `put`, so `freqLists[minFreq].back()` always locates the LFU + LRU victim in $O(1)$ without a heap.

### 5. Important Edge Cases

- **`capacity == 0`:** Guarded by `if (cap <= 0) return;` in `put`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(1)$ average | Direct hash map lookups and constant-time list node splice/erase. |
| **Space** | $O(\text{capacity})$ | Stores at most `capacity` nodes across `keyTable` and `freqLists`. |

> **Interview Pattern:** Frequency-Bucketed LRU Lists + `minFreq` Pointer. Bucket keys by frequency into per-frequency LRU lists so tie-breaking and eviction both execute in $O(1)$.
