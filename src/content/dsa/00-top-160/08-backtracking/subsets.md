---
title: Subsets
order: 77
subsection: "Backtracking"
difficulty: Medium
leetcode: https://leetcode.com/problems/subsets/
tags: [dsa, cpp, faang-160, backtracking, bit-manipulation, arrays]
---

# LeetCode 78 — Subsets

**LeetCode:** [Subsets](https://leetcode.com/problems/subsets/)

## Problem

Given an integer array `nums` of **unique** elements, return all possible **subsets** (the power set). The solution set must not contain duplicate subsets, and you may return the solution in any order.

**Example:**
```text
Input:  nums = {1, 2, 3}
Output: {{}, {1}, {2}, {3}, {1, 2}, {1, 3}, {2, 3}, {1, 2, 3}}
Explanation: Every node in the forward-only choice tree represents a valid distinct subset.
```

---

## Optimal Approach: Forward-Index Backtracking Tree

### 1. Core Intuition

Every subset of an $n$-element set corresponds to a strictly increasing sequence of chosen indices $0 \le i_1 < i_2 < \dots < i_k < n$. Enforcing a `start` index boundary prevents generating duplicate permutations such as `{1, 2}` and `{2, 1}`:
1. At the start of `dfs(start)`, immediately append the current `path` to `res` (recording subsets of every size from `0` to `n`).
2. Loop `i` from `start` to `n - 1`:
   - Choose `nums[i]` (`path.push_back(nums[i])`).
   - Recurse forward with `dfs(i + 1)`.
   - Undo the choice (`path.pop_back()`).

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
    void dfs(const vector<int>& nums, int start, vector<int>& path, vector<vector<int>>& res) {
        res.push_back(path);

        for (int i = start; i < static_cast<int>(nums.size()); ++i) {
            path.push_back(nums[i]);
            dfs(nums, i + 1, path, res);
            path.pop_back();
        }
    }

public:
    vector<vector<int>> subsets(vector<int>& nums) {
        vector<vector<int>> res;
        res.reserve(1 << nums.size());
        vector<int> path;
        dfs(nums, 0, path, res);
        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 2, 3}`

- `dfs(0, path={})` $\rightarrow$ records `{}`
  - `i = 0 (1)`: `dfs(1, path={1})` $\rightarrow$ records `{1}`
    - `i = 1 (2)`: `dfs(2, path={1, 2})` $\rightarrow$ records `{1, 2}`
      - `i = 2 (3)`: `dfs(3, path={1, 2, 3})` $\rightarrow$ records `{1, 2, 3}`
    - `i = 2 (3)`: `dfs(3, path={1, 3})` $\rightarrow$ records `{1, 3}`
  - `i = 1 (2)`: `dfs(2, path={2})` $\rightarrow$ records `{2}`
    - `i = 2 (3)`: `dfs(3, path={2, 3})` $\rightarrow$ records `{2, 3}`
  - `i = 2 (3)`: `dfs(3, path={3})` $\rightarrow$ records `{3}`

**Final Output:** `{{}, {1}, {1, 2}, {1, 2, 3}, {1, 3}, {2}, {2, 3}, {3}}`

### 4. Why This Works

Pre-allocating `res.reserve(1 << nums.size())` avoids geometric vector reallocations, and advancing `i + 1` guarantees every index is considered at most once in canonical ascending order.

### 5. Important Edge Cases & Follow-Ups

- **Single-element input (`nums = {0}`):** Produces `{{}, {0}}`.
- **Follow-up — Bitmask enumeration:** Iterate `mask` from `0` to `(1 << n) - 1` and include `nums[i]` whenever `(mask >> i) & 1` is set—achieves the same $O(n \cdot 2^n)$ time iteratively without recursion.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \cdot 2^n)$ | Generates $2^n$ subsets, copying an average of $n / 2$ elements per subset. |
| **Space** | $O(n)$ auxiliary | Recursion call stack and active `path` vector grow to depth at most $n$ (excluding output). |

> **Interview Pattern:** Forward-Index Subset Tree (`dfs(i + 1)` + pre-order `res.push_back(path)`). Base template for Subsets II (LC 90) and Combination Sum (LC 39/40).
