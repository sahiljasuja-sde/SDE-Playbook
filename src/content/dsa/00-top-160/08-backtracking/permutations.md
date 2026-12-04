---
title: Permutations
order: 81
subsection: "Backtracking"
difficulty: Medium
leetcode: https://leetcode.com/problems/permutations/
tags: [dsa, cpp, faang-160, backtracking, arrays]
---

# LeetCode 46 — Permutations

**LeetCode:** [Permutations](https://leetcode.com/problems/permutations/)

## Problem

Given an array `nums` of **distinct** integers, return all the possible **permutations**. You can return the answer in any order.

**Example:**
```text
Input:  nums = {1, 2, 3}
Output: {{1, 2, 3}, {1, 3, 2}, {2, 1, 3}, {2, 3, 1}, {3, 1, 2}, {3, 2, 1}}
Explanation: Partitioning nums into fixed prefix [0..idx-1] and unchosen suffix [idx..n-1] generates all n! permutations in-place without a visited array.
```

---

## Optimal Approach: In-Place Prefix/Suffix Swap Backtracking

### 1. Core Intuition

At recursion depth `idx`, elements `nums[0 .. idx - 1]` are already locked in place, while `nums[idx .. n - 1]` hold the remaining unused candidates:
1. **Base case:** When `idx == n`, all positions are filled—append `nums` to `res` and return.
2. **Choice loop:** For each candidate index `i` from `idx` to `n - 1`:
   - Swap `nums[idx]` with `nums[i]` to place `nums[i]` into slot `idx`.
   - Recurse `dfs(idx + 1, nums, res)`.
   - Swap back `nums[idx]` with `nums[i]` to restore the array state.

### 2. Optimal C++ Solution

```cpp
#include <utility>
#include <vector>
using namespace std;

class Solution {
    void dfs(int idx, vector<int>& nums, vector<vector<int>>& res) {
        int n = static_cast<int>(nums.size());
        if (idx == n) {
            res.push_back(nums);
            return;
        }

        for (int i = idx; i < n; ++i) {
            swap(nums[idx], nums[i]);
            dfs(idx + 1, nums, res);
            swap(nums[idx], nums[i]);
        }
    }

public:
    vector<vector<int>> permute(vector<int>& nums) {
        vector<vector<int>> res;
        int fact = 1;
        for (int i = 2; i <= static_cast<int>(nums.size()); ++i) {
            fact *= i;
        }
        res.reserve(fact);

        dfs(0, nums, res);
        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 2, 3}`

- `idx = 0`:
  - `i = 0` (`swap(0, 0)` $\rightarrow$ `{1, 2, 3}`):
    - `idx = 1, i = 1` $\rightarrow$ `{1, 2, 3}` (`idx = 2` records `{1, 2, 3}`).
    - `idx = 1, i = 2` (`swap(1, 2)`) $\rightarrow$ `{1, 3, 2}` (`idx = 2` records `{1, 3, 2}`).
  - `i = 1` (`swap(0, 1)` $\rightarrow$ `{2, 1, 3}`):
    - `idx = 1` branches yield `{2, 1, 3}` and `{2, 3, 1}`.
  - `i = 2` (`swap(0, 2)` $\rightarrow$ `{3, 2, 1}`):
    - `idx = 1` branches yield `{3, 2, 1}` and `{3, 1, 2}`.

**Final Output:** `{{1, 2, 3}, {1, 3, 2}, {2, 1, 3}, {2, 3, 1}, {3, 2, 1}, {3, 1, 2}}`

### 4. Why This Works

Because `nums` contains distinct integers, swapping each element from `[idx .. n - 1]` into position `idx` creates $n \times (n - 1) \times \dots \times 1 = n!$ distinct execution paths with zero auxiliary `used` array or `path` buffer overhead.

### 5. Important Edge Cases & Follow-Ups

- **Single-element array (`nums = {1}`):** `idx == 0` swaps `(0, 0)` and records `{{1}}`.
- **Follow-up — Lexicographically next permutation in $O(n)$ time and $O(1)$ space:** Use `std::next_permutation` (find rightmost ascent `nums[i] < nums[i + 1]`, swap with rightmost larger element, reverse suffix).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \cdot n!)$ | Generates $n!$ permutations, copying a vector of size $n$ at each leaf. |
| **Space** | $O(n)$ auxiliary | In-place swaps use only $O(n)$ recursion stack depth (excluding the $n!$ output). |

> **Interview Pattern:** In-Place Prefix/Suffix Swap (`for (int i = idx; i < n; ++i) { swap(nums[idx], nums[i]); dfs(idx + 1); swap(nums[idx], nums[i]); }`).
