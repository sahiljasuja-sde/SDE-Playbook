---
title: Combination Sum
order: 79
subsection: "Backtracking"
difficulty: Medium
leetcode: https://leetcode.com/problems/combination-sum/
tags: [dsa, cpp, faang-160, backtracking, arrays]
---

# LeetCode 39 — Combination Sum

**LeetCode:** [Combination Sum](https://leetcode.com/problems/combination-sum/)

## Problem

Given an array of **distinct** positive integers `candidates` and a positive integer `target`, return a list of all **unique combinations** of `candidates` where the chosen numbers sum to `target`. The **same** number may be chosen from `candidates` an **unlimited number of times**. Two combinations are unique if the frequency of at least one of the chosen numbers is different.

**Example:**
```text
Input:  candidates = {2, 3, 6, 7}, target = 7
Output: {{2, 2, 3}, {7}}
Explanation: 2 + 2 + 3 = 7 and 7 = 7; sorting enables immediate branch pruning once candidates[i] > remain.
```

---

## Optimal Approach: Sorted Pruning + Same-Index Reuse Backtracking

### 1. Core Intuition

To allow unlimited reuse of an element without generating duplicate permutations (e.g., `{2, 3, 2}` vs `{2, 2, 3}`), restrict choices to indices `>= start` and pass **`i` (rather than `i + 1`)** into the recursive call:
1. Sort `candidates` in ascending order.
2. In `dfs(start, remain)`:
   - If `remain == 0`, append `path` to `res` and return.
   - Loop `i` from `start` to `n - 1`:
     - If `candidates[i] > remain`, **`break` immediately**—since `candidates` is sorted, all subsequent candidates also exceed `remain`.
     - Push `candidates[i]`, recurse `dfs(i, remain - candidates[i])`, and pop `candidates[i]`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
    void dfs(const vector<int>& candidates, int start, int remain,
             vector<int>& path, vector<vector<int>>& res) {
        if (remain == 0) {
            res.push_back(path);
            return;
        }

        for (int i = start; i < static_cast<int>(candidates.size()); ++i) {
            if (candidates[i] > remain) {
                break;
            }
            path.push_back(candidates[i]);
            dfs(candidates, i, remain - candidates[i], path, res);
            path.pop_back();
        }
    }

public:
    vector<vector<int>> combinationSum(vector<int>& candidates, int target) {
        sort(candidates.begin(), candidates.end());
        vector<vector<int>> res;
        vector<int> path;
        dfs(candidates, 0, target, path, res);
        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `candidates = {2, 3, 6, 7}`, `target = 7`

- `dfs(0, remain=7, {})`:
  - `i = 0 (2)`: `dfs(0, remain=5, {2})`
    - `i = 0 (2)`: `dfs(0, remain=3, {2, 2})`
      - `i = 0 (2)`: `dfs(0, remain=1, {2, 2, 2})` $\rightarrow$ `2 > 1` breaks!
      - `i = 1 (3)`: `dfs(1, remain=0, {2, 2, 3})` $\rightarrow$ records `{2, 2, 3}`!
    - `i = 1 (3)`: `dfs(1, remain=2, {2, 3})` $\rightarrow$ `3 > 2` breaks!
    - `i = 2 (6)`: `6 > 5` breaks!
  - `i = 1 (3)`: `dfs(1, remain=4, {3})` $\rightarrow$ `3` leads to `remain=1` (breaks), `6 > 4` breaks.
  - `i = 2 (6)`: `dfs(2, remain=1, {6})` $\rightarrow$ `6 > 1` breaks.
  - `i = 3 (7)`: `dfs(3, remain=0, {7})` $\rightarrow$ records `{7}`!

**Final Output:** `{{2, 2, 3}, {7}}`

### 4. Why This Works

Sorting transforms the validity check `candidates[i] <= remain` into a monotonic prefix property, pruning entire subtrees the instant a candidate overshoots the remaining sum.

### 5. Important Edge Cases & Follow-Ups

- **No valid combination (`candidates = {2}, target = 1`):** Breaks on the very first check and returns `{}`.
- **Follow-up — Count the number of combinations only (LC 377 / Coin Change II):** Use 1D Dynamic Programming (`dp[s] += dp[s - c]`) in $O(N \cdot \text{target})$ time instead of enumerating all combinations.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(N^{T/M + 1})$ | Worst-case branching factor $N$ up to maximum depth $T / M$ ($T = \text{target}$, $M = \min(\text{candidates})$). |
| **Space** | $O(T / M)$ auxiliary | Longest valid combination has at most $\lfloor T / M \rfloor$ elements on the call stack. |

> **Interview Pattern:** Sorted Early-Break + Same-Index Reuse (`if (cand[i] > remain) break; dfs(i, remain - cand[i]);`).
