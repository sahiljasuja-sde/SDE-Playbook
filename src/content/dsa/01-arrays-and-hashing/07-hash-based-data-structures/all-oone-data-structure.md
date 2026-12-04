---
title: All O`one Data Structure
order: 67
subsection: Hash-Based Data Structures
difficulty: Hard
leetcode: https://leetcode.com/problems/all-oone-data-structure/
tags: [dsa, cpp, hashing, doubly-linked-list, design]
---

# LeetCode 432 — All O`one Data Structure

**LeetCode:** [All O`one Data Structure](https://leetcode.com/problems/all-oone-data-structure/)

## Problem

Design a data structure to store string counts supporting **strictly $O(1)$ average time** for every operation:
- `inc(string key)`: Increments the count of `key` by `1` (inserting with count `1` if absent).
- `dec(string key)`: Decrements the count of `key` by `1` (removing `key` if count drops to `0`).
- `string getMaxKey()`: Returns one of the keys with the **maximal** count, or `""` if empty.
- `string getMinKey()`: Returns one of the keys with the **minimal** count, or `""` if empty.

**Example:**
```text
Input:  inc("hello"), inc("hello"), getMaxKey(), getMinKey(), inc("leet"), getMaxKey(), getMinKey()
Output: "hello", "hello", "hello", "leet"
```

---

## Optimal Approach: Sorted Doubly Linked List of Frequency Buckets + Key Map

### 1. Core Intuition

Because `inc` and `dec` change a key's frequency by **exactly `±1`**, a key only ever moves to an **adjacent** frequency bucket (`freq + 1` or `freq - 1`):
- Maintain `list<Bucket> buckets` sorted in strictly increasing order of `Bucket::count`, where each `Bucket` stores `int count` and `unordered_set<string> keys`.
- Maintain `unordered_map<string, list<Bucket>::iterator> keyToBucket` mapping each active key to its current bucket iterator.
- **`inc(key)`:**
  - If `key` is new: ensure `buckets.front()` has `count == 1` (inserting `{1, {}}` at `begin()` if needed) and insert `key` there.
  - Otherwise: let `curr = keyToBucket[key]` and `nxt = next(curr)`. If `nxt == buckets.end() || nxt->count != curr->count + 1`, insert a new bucket `{curr->count + 1, {}}` right before `nxt`. Move `key` to that bucket, and erase `curr` if `curr->keys.empty()`.
- **`dec(key)`:** Mirror symmetrically to `prev(curr)` (or remove `key` completely if `curr->count == 1`).
- **`getMaxKey()` / `getMinKey()`:** Return `*buckets.back().keys.begin()` and `*buckets.front().keys.begin()` in $O(1)$!

### 2. Optimal C++ Solution

```cpp
#include <iterator>
#include <list>
#include <string>
#include <unordered_map>
#include <unordered_set>
using namespace std;

class AllOne {
    struct Bucket {
        int count;
        unordered_set<string> keys;
    };

    list<Bucket> buckets;  // Strictly ascending by count
    unordered_map<string, list<Bucket>::iterator> keyToBucket;

public:
    AllOne() = default;

    void inc(string key) {
        auto it = keyToBucket.find(key);

        if (it == keyToBucket.end()) {
            if (buckets.empty() || buckets.front().count != 1) {
                buckets.push_front(Bucket{1, {}});
            }
            buckets.front().keys.insert(key);
            keyToBucket[key] = buckets.begin();
            return;
        }

        auto curr = it->second;
        auto nxt = next(curr);
        int nextCount = curr->count + 1;

        if (nxt == buckets.end() || nxt->count != nextCount) {
            nxt = buckets.insert(nxt, Bucket{nextCount, {}});
        }

        nxt->keys.insert(key);
        keyToBucket[key] = nxt;

        curr->keys.erase(key);
        if (curr->keys.empty()) {
            buckets.erase(curr);
        }
    }

    void dec(string key) {
        auto curr = keyToBucket[key];
        int prevCount = curr->count - 1;

        if (prevCount == 0) {
            keyToBucket.erase(key);
        } else {
            auto prv = (curr == buckets.begin()) ? buckets.end() : prev(curr);
            if (prv == buckets.end() || prv->count != prevCount) {
                prv = buckets.insert(curr, Bucket{prevCount, {}});
            }
            prv->keys.insert(key);
            keyToBucket[key] = prv;
        }

        curr->keys.erase(key);
        if (curr->keys.empty()) {
            buckets.erase(curr);
        }
    }

    string getMaxKey() {
        return buckets.empty() ? "" : *buckets.back().keys.begin();
    }

    string getMinKey() {
        return buckets.empty() ? "" : *buckets.front().keys.begin();
    }
};
```

### 3. Detailed Dry Run

- `inc("hello")`: `buckets = [{1: {"hello"}}]`.
- `inc("hello")`: creates bucket `2`, erases empty bucket `1` $\rightarrow$ `buckets = [{2: {"hello"}}]`.
- `getMaxKey()` / `getMinKey()`: both read `"hello"`.
- `inc("leet")`: prepends bucket `1` $\rightarrow$ `buckets = [{1: {"leet"}}, {2: {"hello"}}]`.
- `getMaxKey()` $\rightarrow$ `"hello"`, `getMinKey()` $\rightarrow$ `"leet"`.

### 4. Why This Works

Eliminating empty buckets immediately (`if (curr->keys.empty()) buckets.erase(curr);`) guarantees `buckets.front()` and `buckets.back()` are always non-empty, giving $O(1)$ min/max key queries without heaps or ordered maps.

### 5. Important Edge Cases

- **Empty structure (`getMaxKey()` / `getMinKey()`):** `buckets.empty()` returns `""` safely.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(1)$ average | Every operation executes constant pointer/iterator updates and hash-set edits. |
| **Space** | $O(N)$ | Stores $N$ active keys across non-empty frequency buckets. |

> **Interview Pattern:** Doubly Linked List of Non-Empty Frequency Buckets. Whenever keys step by `±1` and both min and max keys are queried in $O(1)$, link non-empty frequency buckets in sorted order.
