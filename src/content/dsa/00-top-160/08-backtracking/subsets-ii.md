---
title: Subsets II
order: 78
subsection: "Backtracking"
difficulty: Medium
leetcode: https://leetcode.com/problems/subsets-ii/
tags: [dsa, cpp, faang-160, backtracking, sorting, arrays]
---

# LeetCode 90 — Subsets II

**LeetCode:** [Subsets II](https://leetcode.com/problems/subsets-ii/)

## Problem

Given an integer array `nums` that **may contain duplicates**, return all possible **subsets** (the power set). The solution set **must not contain duplicate subsets**, and you may return the solution in any order.

**Example:**
```text
Input:  nums = {1, 2, 2}
Output: {{}, {1}, {1, 2}, {1, 2, 2}, {2}, {2, 2}}
Explanation: Sorting groups duplicates together so same-depth sibling branches skip repeated values while deeper recursive calls still keep them.
```

---

## Optimal Approach: Sort + Same-Depth Sibling Deduplication (`i > start`)

### 1. Core Intuition

When `nums = {1, 2, 2}` has duplicate `2`s:
- **Vertical (depth) duplicates** like `{1, 2, 2}` are **valid** (we pick the first `2` at `start = 1`, then pick the second `2` at `start = 2`).
- **Horizontal (sibling) duplicates** at the **same recursion depth** are **invalid** (picking the second `2` at `i = 2` when `start = 1` produces `{1, 2}` again).

Sorting `nums` first places identical elements adjacently, allowing `if (i > start && nums[i] == nums[i - 1]) continue;` to prune duplicate sibling branches in $O(1)$ without a hash set.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
    void dfs(const vector<int>& nums, int start, vector<int>& path, vector<vector<int>>& res) {
        res.push_back(path);

        for (int i = start; i < static_cast<int>(nums.size()); ++i) {
            if (i > start && nums[i] == nums[i - 1]) {
                continue;
            }
            path.push_back(nums[i]);
            dfs(nums, i + 1, path, res);
            path.pop_back();
        }
    }

public:
    vector<vector<int>> subsetsWithDup(vector<int>& nums) {
        sort(nums.begin(), nums.end());
        vector<vector<int>> res;
        vector<int> path;
        dfs(nums, 0, path, res);
        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {2, 1, 2}` $\xrightarrow{\text{sort}}$ `{1, 2, 2}`

- `dfs(0, {})` $\rightarrow$ records `{}`
  - `i = 0 (1)`: `dfs(1, {1})` $\rightarrow$ records `{1}`
    - `i = 1 (2)`: `i == start (1)` $\rightarrow$ allowed! `dfs(2, {1, 2})` $\rightarrow$ records `{1, 2}`
      - `i = 2 (2)`: `i == start (2)` $\rightarrow$ allowed! `dfs(3, {1, 2, 2})` $\rightarrow$ records `{1, 2, 2}`
    - `i = 2 (2)`: `i > start (2 > 1)` and `nums[2] == nums[1]` $\rightarrow$ **skipped!**
  - `i = 1 (2)`: `i > start (1 > 0)` but `nums[1] != nums[0]` $\rightarrow$ allowed! `dfs(2, {2})` $\rightarrow$ records `{2}`
    - `i = 2 (2)`: `i == start (2)` $\rightarrow$ allowed! `dfs(3, {2, 2})` $\rightarrow$ records `{2, 2}`
  - `i = 2 (2)`: `i > start (2 > 0)` and `nums[2] == nums[1]` $\rightarrow$ **skipped!**

**Final Output:** `{{}, {1}, {1, 2}, {1, 2, 2}, {2}, {2, 2}}`

### 4. Why This Works

Condition `i > start` distinguishes the first occurrence of a value at the current tree level (`i == start`) from duplicate sibling branches (`i > start`), preserving every valid multiplicity count while eliminating duplicate subsets.

### 5. Important Edge Cases & Follow-Ups

- **All identical elements (`nums = {2, 2, 2}`):** Produces exactly `{{}, {2}, {2, 2}, {2, 2, 2}}` ($n + 1$ subsets).
- **Unsorted input (`nums = {4, 4, 4, 1, 4}`):** Sorting upfront guarantees identical elements are contiguous.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \cdot 2^n)$ | $O(n \log n)$ sort plus at most $2^n$ subsets copied in $O(n)$ each. |
| **Space** | $O(n)$ auxiliary | Recursion stack and `path` buffer bounded by $n$ (plus $O(\log n)$ sort stack). |

> **Interview Pattern:** Sort + Horizontal Level Guard (`if (i > start && nums[i] == nums[i - 1]) continue;`). Memorize why `i > start` (not `i > 0`) is mandatory.
