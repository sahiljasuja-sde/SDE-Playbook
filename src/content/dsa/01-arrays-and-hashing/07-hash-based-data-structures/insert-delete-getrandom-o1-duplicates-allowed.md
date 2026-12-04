---
title: Insert Delete GetRandom O(1) - Duplicates Allowed
order: 63
subsection: Hash-Based Data Structures
difficulty: Hard
leetcode: https://leetcode.com/problems/insert-delete-getrandom-o1-duplicates-allowed/
tags: [dsa, cpp, hashing, design, hash-map, array]
---

# LeetCode 381 — Insert Delete GetRandom O(1) - Duplicates Allowed

**LeetCode:** [Insert Delete GetRandom O(1) - Duplicates Allowed](https://leetcode.com/problems/insert-delete-getrandom-o1-duplicates-allowed/)

## Problem

Design a multiset data structure `RandomizedCollection` supporting duplicate values in **average $O(1)$ time** per operation:
- `bool insert(int val)`: Inserts `val` (even if already present); returns `true` if `val` was **not** present before, `false` otherwise.
- `bool remove(int val)`: Removes one copy of `val` if present; returns `true` if removed, `false` otherwise.
- `int getRandom()`: Returns a random element weighted proportionally to its multiplicity.

**Example:**
```text
Input:  insert(1), insert(1), insert(2), getRandom(), remove(1), getRandom()
Output: true, false, true, 1 (2/3 prob), true, 1 or 2 (1/2 prob)
```

---

## Optimal Approach: Contiguous `vector<int>` + `val -> unordered_set<int>` Index Sets

### 1. Core Intuition

Extend LC 380 to support duplicate values:
- `vector<int> vals` stores all active element copies densely (so `vals[rand() % vals.size()]` samples proportionally to frequency in $O(1)$!).
- `unordered_map<int, unordered_set<int>> indices` maps each distinct `val` to the set of all positions in `vals` currently holding `val`.
- **Swap-with-Back on `remove(val)`:**
  1. Grab any index `removeIdx = *indices[val].begin()` and erase `removeIdx` from `indices[val]`.
  2. Let `lastIdx = vals.size() - 1` and `lastVal = vals.back()`.
  3. If `removeIdx != lastIdx`: overwrite `vals[removeIdx] = lastVal`, erase `lastIdx` from `indices[lastVal]`, and insert `removeIdx` into `indices[lastVal]`.
  4. Pop `vals.pop_back()` and erase `val` from `indices` if its index set is now empty.

### 2. Optimal C++ Solution

```cpp
#include <cstdlib>
#include <unordered_map>
#include <unordered_set>
#include <vector>
using namespace std;

class RandomizedCollection {
    vector<int> vals;
    unordered_map<int, unordered_set<int>> indices;

public:
    RandomizedCollection() = default;

    bool insert(int val) {
        bool isNew = indices[val].empty();
        indices[val].insert(static_cast<int>(vals.size()));
        vals.push_back(val);
        return isNew;
    }

    bool remove(int val) {
        auto it = indices.find(val);
        if (it == indices.end() || it->second.empty()) return false;

        int removeIdx = *it->second.begin();
        it->second.erase(removeIdx);

        int lastIdx = static_cast<int>(vals.size()) - 1;
        int lastVal = vals[lastIdx];

        if (removeIdx != lastIdx) {
            vals[removeIdx] = lastVal;
            indices[lastVal].erase(lastIdx);
            indices[lastVal].insert(removeIdx);
        }

        vals.pop_back();
        if (it->second.empty()) {
            indices.erase(it);
        }

        return true;
    }

    int getRandom() {
        return vals[rand() % vals.size()];
    }
};
```

### 3. Detailed Dry Run

- `insert(1)`: `vals = {1}`, `indices[1] = {0}`, returns `true`.
- `insert(1)`: `vals = {1, 1}`, `indices[1] = {0, 1}`, returns `false`.
- `insert(2)`: `vals = {1, 1, 2}`, `indices[2] = {2}`, returns `true`.
- `remove(1)`: `removeIdx = 0`, `lastIdx = 2`, `lastVal = 2`:
  - `vals[0] = 2`, `indices[2]` updates `{2} -> {0}`, `vals.pop_back()` $\rightarrow$ `vals = {2, 1}`, `indices = {1: {1}, 2: {0}}`, returns `true`.

### 4. Why This Works

Guarding with `if (removeIdx != lastIdx)` cleanly handles both removing the tail element (`removeIdx == lastIdx`) and removing a duplicate when `lastVal == val` (`removeIdx` was already erased before `lastIdx` is updated to `removeIdx`).

### 5. Important Edge Cases

- **Removing when `lastVal == val` and `removeIdx != lastIdx`:** Erasing `removeIdx` from `indices[val]` *before* erasing `lastIdx` and inserting `removeIdx` prevents erasing the newly inserted `removeIdx`!

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(1)$ average | Constant-time `unordered_set` operations and `vector::pop_back()`. |
| **Space** | $O(n)$ | Stores `n` elements in `vals` and `n` total index entries across `indices`. |

> **Interview Pattern:** Multiset Swap-with-Back (`val -> unordered_set<index>`). Guard `if (removeIdx != lastIdx)` and remove `removeIdx` before updating `lastVal`'s index set to avoid self-clobbering on duplicates.
