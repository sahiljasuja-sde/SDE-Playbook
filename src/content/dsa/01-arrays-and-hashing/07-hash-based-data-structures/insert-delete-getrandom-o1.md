---
title: Insert Delete GetRandom O(1)
order: 33
subsection: Hash-Based Data Structures
difficulty: Medium
leetcode: https://leetcode.com/problems/insert-delete-getrandom-o1/
tags: [dsa, cpp, hashing, design, hash-map, array]
---

# LeetCode 380 — Insert Delete GetRandom O(1)

**LeetCode:** [Insert Delete GetRandom O(1)](https://leetcode.com/problems/insert-delete-getrandom-o1/)

## Problem

Implement the `RandomizedSet` class supporting three operations, each in **average $O(1)$ time**:
- `bool insert(int val)`: Inserts `val` if not present; returns `true` if inserted, `false` otherwise.
- `bool remove(int val)`: Removes `val` if present; returns `true` if removed, `false` otherwise.
- `int getRandom()`: Returns a uniformly random element from the current set.

**Example:**
```text
Input:  insert(1), remove(2), insert(2), getRandom(), remove(1), insert(2), getRandom()
Output: true, false, true, 1 or 2, true, false, 2
```

---

## Optimal Approach: Contiguous `vector<int>` + `val -> index` Hash Map (Swap-with-Back Deletion)

### 1. Core Intuition

- A hash set supports $O(1)$ `insert` and `remove`, **but** cannot index a uniform random element in $O(1)$.
- A `vector<int>` supports $O(1)$ `getRandom()` via `vals[rand() % vals.size()]`, **but** deleting from the middle shifts elements in $O(n)$.

**Combine both:**
1. Store active values densely in `vector<int> vals` and map each value to its current vector index in `unordered_map<int, int> valToIdx`.
2. **Swap-with-Back on `remove(val)`:** Look up `idx = valToIdx[val]`, overwrite `vals[idx] = vals.back()`, update `valToIdx[vals.back()] = idx`, then `vals.pop_back()` and `valToIdx.erase(val)`—all in $O(1)$!

### 2. Optimal C++ Solution

```cpp
#include <cstdlib>
#include <unordered_map>
#include <vector>
using namespace std;

class RandomizedSet {
    vector<int> vals;
    unordered_map<int, int> valToIdx;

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

        // Move last element into the removed slot
        vals[idx] = lastVal;
        valToIdx[lastVal] = idx;

        vals.pop_back();
        valToIdx.erase(it);
        return true;
    }

    int getRandom() {
        return vals[rand() % vals.size()];
    }
};
```

### 3. Detailed Dry Run

- `insert(10)`: `vals = {10}`, `valToIdx = {10: 0}` $\rightarrow$ `true`.
- `insert(20)`: `vals = {10, 20}`, `valToIdx = {10: 0, 20: 1}` $\rightarrow$ `true`.
- `insert(30)`: `vals = {10, 20, 30}`, `valToIdx = {10: 0, 20: 1, 30: 2}` $\rightarrow$ `true`.
- `remove(10)`: `idx = 0`, `lastVal = 30` $\rightarrow$ `vals[0] = 30`, `valToIdx[30] = 0`, `vals.pop_back()`, erase `10` $\rightarrow$ `vals = {30, 20}`, `valToIdx = {30: 0, 20: 1}` $\rightarrow$ `true`.
- `getRandom()`: picks index `0` or `1` uniformly in $O(1)$.

### 4. Why This Works

Swap-with-back preserves the invariant that `vals[0 .. vals.size() - 1]` has zero gaps and `vals[valToIdx[v]] == v` for every element `v`.

### 5. Important Edge Cases

- **Removing the back element itself (`lastVal == val`):** Updating `valToIdx[lastVal] = idx` *before* `valToIdx.erase(it)` ensures `val` is cleanly removed rather than re-inserted into `valToIdx`!

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(1)$ average | Every operation uses constant vector tail operations and $O(1)$ hash map lookups. |
| **Space** | $O(n)$ | Stores `n` elements in `vals` and `n` index mappings in `valToIdx`. |

> **Interview Pattern:** Dense Array + Reverse Index Map (`Swap-with-Back`). Whenever a data structure requires both $O(1)$ deletion by key and $O(1)$ uniform random sampling, store elements in a contiguous vector and swap deleted entries with `back()`.
