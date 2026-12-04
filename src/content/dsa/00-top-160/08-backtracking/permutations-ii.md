---
title: Permutations II
order: 82
subsection: "Backtracking"
difficulty: Medium
leetcode: https://leetcode.com/problems/permutations-ii/
tags: [dsa, cpp, faang-160, backtracking, sorting, arrays]
---

# LeetCode 47 — Permutations II

**LeetCode:** [Permutations II](https://leetcode.com/problems/permutations-ii/)

## Problem

Given a collection of numbers, `nums`, that **might contain duplicates**, return all possible **unique permutations** in any order.

**Example:**
```text
Input:  nums = {1, 1, 2}
Output: {{1, 1, 2}, {1, 2, 1}, {2, 1, 1}}
Explanation: Sorting + enforcing canonical left-to-right usage of duplicate elements (!used[i - 1]) eliminates duplicate permutations cleanly.
```

---

## Optimal Approach: Sorted Canonical-Order `used[]` Backtracking

### 1. Core Intuition

Unlike subsets, permutations scan all indices `0 .. n - 1` at every position, so in-place swapping scrambles sorted order. Instead, sort `nums` upfront and maintain `vector<bool> used(n, false)`:
1. If `used[i]` is already `true`, skip index `i`.
2. **Canonical duplicate order guard:** If `i > 0 && nums[i] == nums[i - 1] && !used[i - 1]`, skip index `i`!
   - Why? When two elements have the same value (`1_a` and `1_b`), requiring `1_a` (`i - 1`) to be placed **before** `1_b` (`i`) guarantees that among the $k!$ identical-value orderings, only the single left-to-right ordering (`1_a` before `1_b`) is ever explored.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
    void dfs(const vector<int>& nums, vector<bool>& used,
             vector<int>& path, vector<vector<int>>& res) {
        int n = static_cast<int>(nums.size());
        if (static_cast<int>(path.size()) == n) {
            res.push_back(path);
            return;
        }

        for (int i = 0; i < n; ++i) {
            if (used[i]) continue;
            if (i > 0 && nums[i] == nums[i - 1] && !used[i - 1]) {
                continue;
            }

            used[i] = true;
            path.push_back(nums[i]);
            dfs(nums, used, path, res);
            path.pop_back();
            used[i] = false;
        }
    }

public:
    vector<vector<int>> permuteUnique(vector<int>& nums) {
        sort(nums.begin(), nums.end());
        int n = static_cast<int>(nums.size());
        vector<vector<int>> res;
        vector<int> path;
        path.reserve(n);
        vector<bool> used(n, false);

        dfs(nums, used, path, res);
        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 1, 2}` (indices `0: 1_a`, `1: 1_b`, `2: 2`)

- **Slot 0:**
  - `i = 0 (1_a)`: `used = [T, F, F]`, `path = {1_a}`
    - **Slot 1:**
      - `i = 1 (1_b)`: `used[0]` is `T` (so `!used[0]` is `false`) $\rightarrow$ allowed! `path = {1_a, 1_b}` $\rightarrow$ Slot 2 picks `2` $\rightarrow$ records `{1, 1, 2}`.
      - `i = 2 (2)`: `path = {1_a, 2}` $\rightarrow$ Slot 2 picks `1_b` $\rightarrow$ records `{1, 2, 1}`.
  - `i = 1 (1_b)`: `nums[1] == nums[0]` and `!used[0]` is `true` $\rightarrow$ **skipped!** (Prevents duplicate `{1_b, 1_a, 2}` and `{1_b, 2, 1}`).
  - `i = 2 (2)`: `path = {2}` $\rightarrow$ Slot 1 picks `1_a`, Slot 2 picks `1_b` $\rightarrow$ records `{2, 1, 1}`.

**Final Output:** `{{1, 1, 2}, {1, 2, 1}, {2, 1, 1}}`

### 4. Why This Works

Enforcing that identical elements are selected strictly in ascending index order (`i - 1` must be `used` before `i` can be `used`) forms a bijection with distinct multiset permutations without any hash set of serialized vectors.

### 5. Important Edge Cases & Follow-Ups

- **All identical elements (`nums = {3, 3, 3}`):** Only `0 -> 1 -> 2` passes the guard, generating `{{3, 3, 3}}` in $O(n)$ steps.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \cdot n!)$ | Upper-bounded by $n!$ permutations with $O(n)$ copy cost per leaf (significantly faster when duplicates exist). |
| **Space** | $O(n)$ auxiliary | `used` boolean array, `path` buffer, and recursion stack each require $O(n)$ space. |

> **Interview Pattern:** Canonical Duplicate Ordering (`if (i > 0 && nums[i] == nums[i - 1] && !used[i - 1]) continue;`). Always sort first and use `used[]` instead of in-place swaps when duplicates exist.
