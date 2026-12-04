---
title: Combination Sum II
order: 80
subsection: "Backtracking"
difficulty: Medium
leetcode: https://leetcode.com/problems/combination-sum-ii/
tags: [dsa, cpp, faang-160, backtracking, sorting, arrays]
---

# LeetCode 40 — Combination Sum II

**LeetCode:** [Combination Sum II](https://leetcode.com/problems/combination-sum-ii/)

## Problem

Given a collection of candidate numbers (`candidates`) that **may contain duplicates** and a target number (`target`), find all **unique combinations** in `candidates` where the candidate numbers sum to `target`. Each number in `candidates` may only be used **once** in the combination, and the solution set must not contain duplicate combinations.

**Example:**
```text
Input:  candidates = {10, 1, 2, 7, 6, 1, 5}, target = 8
Output: {{1, 1, 6}, {1, 2, 5}, {1, 7}, {2, 6}}
Explanation: Combines Subsets II sibling deduplication (i > start) with Combination Sum sorted early-break pruning and i + 1 advancement.
```

---

## Optimal Approach: Sorted Sibling Deduplication + Single-Use Early-Break Backtracking

### 1. Core Intuition

Combine three guards in a single sorted backtracking loop:
1. **Sort `candidates`** ascending so duplicate values are contiguous and larger values appear monotonically later.
2. **Sibling deduplication:** `if (i > start && candidates[i] == candidates[i - 1]) continue;` skips duplicate branches at the same recursion depth while still permitting two separate copies of `1` at consecutive depths (`{1, 1, 6}`).
3. **Target overshoot break:** `if (candidates[i] > remain) break;` prunes all larger elements immediately.
4. **Single-use advancement:** Pass `i + 1` into `dfs` so each array index is used at most once.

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
            if (i > start && candidates[i] == candidates[i - 1]) {
                continue;
            }
            if (candidates[i] > remain) {
                break;
            }
            path.push_back(candidates[i]);
            dfs(candidates, i + 1, remain - candidates[i], path, res);
            path.pop_back();
        }
    }

public:
    vector<vector<int>> combinationSum2(vector<int>& candidates, int target) {
        sort(candidates.begin(), candidates.end());
        vector<vector<int>> res;
        vector<int> path;
        dfs(candidates, 0, target, path, res);
        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `candidates = {2, 5, 2, 1, 2}`, `target = 5` $\xrightarrow{\text{sort}}$ `{1, 2, 2, 2, 5}`

- `i = 0 (1)`: `dfs(1, remain=4, {1})`
  - `i = 1 (2)`: `dfs(2, remain=2, {1, 2})`
    - `i = 2 (2)`: `dfs(3, remain=0, {1, 2, 2})` $\rightarrow$ records `{1, 2, 2}`!
    - `i = 3 (2)`: `i > start (3 > 2)` & `2 == 2` $\rightarrow$ skipped!
    - `i = 4 (5)`: `5 > 2` $\rightarrow$ breaks!
  - `i = 2 (2)`, `i = 3 (2)`: `i > start` & `2 == 2` $\rightarrow$ skipped!
  - `i = 4 (5)`: `5 > 4` $\rightarrow$ breaks!
- `i = 1 (2)`: explores `{2, 2}` (`remain=1`, breaks on `2 > 1`) and skips duplicates.
- `i = 4 (5)`: `dfs(5, remain=0, {5})` $\rightarrow$ records `{5}`!

**Final Output:** `{{1, 2, 2}, {5}}`

### 4. Why This Works

Checking `i > start && candidates[i] == candidates[i - 1]` **before** `candidates[i] > remain` ensures duplicate values are skipped cleanly while monotonically increasing values break out of the loop at the earliest impossible candidate.

### 5. Important Edge Cases & Follow-Ups

- **Many identical elements (`candidates = {1, 1, ..., 1}` (100 ones), `target = 30`):** Sibling deduplication collapses $2^{100}$ redundant subsets down to just $O(n)$ states, avoiding Time Limit Exceeded.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(2^n)$ | Worst-case subset exploration when all elements are distinct and sum $\le \text{target}$. |
| **Space** | $O(n)$ auxiliary | Recursion call stack and `path` vector grow to length at most $n$. |

> **Interview Pattern:** Subsets II Deduplication + Combination Sum Pruning (`i > start && cand[i] == cand[i - 1]` + `cand[i] > remain` break + `dfs(i + 1)`).
