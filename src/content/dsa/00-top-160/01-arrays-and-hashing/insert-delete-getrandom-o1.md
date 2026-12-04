---
title: Insert Delete GetRandom O(1)
order: 12
subsection: "Arrays & Hashing"
difficulty: Medium
leetcode: https://leetcode.com/problems/insert-delete-getrandom-o1/
tags: [dsa, cpp, faang-160, arrays, hash-map, design]
---

# LeetCode 380 — Insert Delete GetRandom O(1)

**LeetCode:** [Insert Delete GetRandom O(1)](https://leetcode.com/problems/insert-delete-getrandom-o1/)

## Problem

Implement the `RandomizedSet` class supporting three operations in **average $O(1)$ time**:
- `bool insert(int val)`: Inserts `val` if not present; returns `true` if inserted, `false` otherwise.
- `bool remove(int val)`: Removes `val` if present; returns `true` if removed, `false` otherwise.
- `int getRandom()`: Returns a random element from the current set with uniform probability.

**Example:**
```text
Input:  insert(1), remove(2), insert(2), getRandom(), remove(1), insert(2), getRandom()
Output: true, false, true, (1 or 2), true, false, 2
```

---

## Optimal Approach: Dense `vector<int>` + Hash Map Swap-With-Tail Deletion

### 1. Core Intuition

No single standard container offers $O(1)$ lookup, $O(1)$ deletion, **and** $O(1)$ uniform random indexing simultaneously—so pair two complementary structures:
- `vector<int> vals`: Contiguous dense storage enabling $O(1)$ uniform random indexing (`vals[rand() % vals.size()]`).
- `unordered_map<int, int> valToIdx`: Maps each value to its current index in `vals`.

**$O(1)$ Removal Trick:** Deleting from the middle of a `vector` normally shifts elements in $O(n)$. Instead, overwrite `vals[idx]` with `vals.back()`, update `valToIdx[vals.back()] = idx`, `vals.pop_back()`, and erase `val` from `valToIdx`!

### 2. Optimal C++ Solution

```cpp
#include <random>
#include <unordered_map>
#include <vector>
using namespace std;

class RandomizedSet {
    vector<int> vals;
    unordered_map<int, int> valToIdx;
    mt19937 rng{random_device{}()};

public:
    RandomizedSet() = default;

    bool insert(int val) {
        if (valToIdx.count(val)) return false;

        valToIdx[val] = static_cast<int>(vals.size());
        vals.push_back(val);
        return true;
    }

    bool remove(int val) {
        auto it = valToIdx.find(val);
        if (it == valToIdx.end()) return false;

        int idx = it->second;
        int lastVal = vals.back();

        vals[idx] = lastVal;
        valToIdx[lastVal] = idx;

        vals.pop_back();
        valToIdx.erase(it);
        return true;
    }

    int getRandom() {
        uniform_int_distribution<size_t> dist(0, vals.size() - 1);
        return vals[dist(rng)];
    }
};
```

### 3. Detailed Dry Run

- `insert(10)` $\rightarrow$ `vals = {10}`, `valToIdx = {10: 0}`.
- `insert(20)` $\rightarrow$ `vals = {10, 20}`, `valToIdx = {10: 0, 20: 1}`.
- `remove(10)`: `idx = 0`, `lastVal = 20` $\rightarrow$ `vals[0] = 20`, `valToIdx[20] = 0`, `vals.pop_back()`, erase `10` $\rightarrow$ `vals = {20}`, `valToIdx = {20: 0}`.
- `getRandom()` $\rightarrow$ returns `20`.

### 4. Why This Works

Updating `valToIdx[lastVal] = idx` **before** calling `valToIdx.erase(it)` handles the case where `val` is already `vals.back()` without leaving a stale map entry.

### 5. Important Edge Cases & Follow-Ups

- **Removing the sole/last element (`vals = {10}`, `remove(10)`):** `vals[0] = 10`, `valToIdx[10] = 0`, then `vals.pop_back()` and `valToIdx.erase(it)` cleanly empty both containers.
- **Follow-up — Duplicates allowed (LC 381):** Map each value to `unordered_set<int>` of indices in `vals`, swapping any one index of `val` with `vals.back()` and updating the moved index in `lastVal`'s index set.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(1)$ average per operation | `vector::push_back`, `pop_back`, random indexing, and hash map operations are all $O(1)$ average. |
| **Space** | $O(n)$ | Stores $n$ elements in `vals` and $n$ index mappings in `valToIdx`. |

> **Interview Pattern:** Vector + Index-Map Swap-With-Back (`vals[idx] = vals.back(); idxMap[vals.back()] = idx; vals.pop_back();`). Canonical trick for $O(1)$ unordered deletion in contiguous arrays.
