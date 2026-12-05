---
title: Longest Arithmetic Subsequence
order: 1051
difficulty: Medium
leetcode: https://leetcode.com/problems/longest-arithmetic-subsequence/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, lis]
subsection: "Dynamic Programming - Longest Increasing Subsequence"
---

# LeetCode 1027 — Longest Arithmetic Subsequence

**LeetCode:** [Longest Arithmetic Subsequence](https://leetcode.com/problems/longest-arithmetic-subsequence/)

## Problem

Given an array `nums` of integers, return *the length of the longest arithmetic subsequence in `nums`*. Recall that a subsequence of `nums` is a list `nums[i_1], nums[i_2], ..., nums[i_k]` where `nums[i_{j+1}] - nums[i_j]` is constant for all `0 <= j < k - 1`.

**Example:**
```text
Input:  nums = {9, 4, 7, 2, 10}
Output: 3
Explanation: The longest arithmetic subsequence is {4, 7, 10} with common difference +3 (length 3).
```

---

## Optimal Approach: Offset-Indexed 2D Difference Table DP ($O(n^2)$)

### 1. Core Intuition

When the common difference `d` is **not fixed**, a state must track both the **ending index `i`** and the **common difference `d = nums[i] - nums[j]`**:
$$\text{dp}[i][d] = 1 + \text{dp}[j][d] \quad \forall j < i$$
Because `0 <= nums[i] <= 500`, `d` is strictly bounded within `[-500, +500]`. Shifting by `+500` maps `d` into `[0, 1000]`, allowing a flat `vector<vector<int>> dp(n, vector<int>(1001, 1))` that avoids hash-map collision and allocation overhead.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int longestArithSeqLength(vector<int>& nums) {
        int n = static_cast<int>(nums.size());
        // Value range [0, 500] -> difference range [-500, 500] shifted by +500 -> [0, 1000]
        constexpr int OFFSET = 500;
        vector<vector<int>> dp(n, vector<int>(1001, 1));

        int maxLen = 2;
        for (int i = 1; i < n; ++i) {
            for (int j = 0; j < i; ++j) {
                int diffIdx = nums[i] - nums[j] + OFFSET;
                dp[i][diffIdx] = dp[j][diffIdx] + 1;
                maxLen = max(maxLen, dp[i][diffIdx]);
            }
        }

        return maxLen;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {9, 4, 7, 2, 10}` (`OFFSET = 500`)

- `i = 1 (4)`: `j = 0 (9)` $\rightarrow$ `d = -5`: `dp[1][495] = 2`.
- `i = 2 (7)`:
  - `j = 0 (9)` $\rightarrow$ `d = -2`: `dp[2][498] = 2`.
  - `j = 1 (4)` $\rightarrow$ `d = +3`: `dp[2][503] = 2`.
- `i = 3 (2)`:
  - `j = 1 (4)` $\rightarrow$ `d = -2`: `dp[3][498] = 2`.
  - `j = 2 (7)` $\rightarrow$ `d = -5`: `dp[3][495] = 2`.
- `i = 4 (10)`:
  - `j = 2 (7)` $\rightarrow$ `d = +3`: `dp[4][503] = dp[2][503] + 1 = 3` (`maxLen = 3`).

**Final Output:** `3`

### 4. Why This Works

Any pair `(j, i)` with `j < i` uniquely fixes `d = nums[i] - nums[j]` and extends the unique longest arithmetic chain ending at `j` with difference `d` (initialized to `1` for standalone element `nums[j]`).

### 5. Important Edge Cases & Follow-Ups

- **Minimum input length (`n == 2`, e.g., `nums = {3, 6}`):** Any two elements form a valid arithmetic progression of length `2`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n^2)$ | Evaluates all $\binom{n}{2}$ pairs `(j, i)` with $O(1)$ direct array indexing. |
| **Space** | $O(n \cdot V)$ | Dense table of size `n x 1001` where $V = \max(\text{nums}) - \min(\text{nums}) + 1$. |

> **Interview Pattern:** Two-Variable LIS (`dp[i][diff + OFFSET] = dp[j][diff + OFFSET] + 1`). Prefer offset-indexed `vector<vector<int>>` over `vector<unordered_map<int, int>>` whenever value bounds are small.
