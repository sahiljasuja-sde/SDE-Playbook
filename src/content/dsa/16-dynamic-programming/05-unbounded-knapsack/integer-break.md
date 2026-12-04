---
title: Integer Break
order: 1041
difficulty: Medium
leetcode: https://leetcode.com/problems/integer-break/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, unbounded-knapsack, math]
subsection: "Dynamic Programming - Unbounded Knapsack"
---

# LeetCode 343 — Integer Break

**LeetCode:** [Integer Break](https://leetcode.com/problems/integer-break/)

## Problem

Given an integer `n` (`2 <= n <= 58`), break it into the sum of `k` **positive integers**, where `k >= 2`, and maximize the product of those integers. Return *the maximum product you can get*.

**Example:**
```text
Input:  n = 10
Output: 36
Explanation: 10 = 3 + 3 + 4 yields maximum product 3 * 3 * 4 = 36.
```

---

## Optimal Approach: Two-Way vs Multi-Way Split DP ($O(n)$ Space)

### 1. Core Intuition

When splitting integer `i` with first piece `j` (`1 <= j <= i / 2`), the remaining sum `i - j` can either:
1. **Stay unsplit** as a single term `i - j` (giving product `j * (i - j)` — crucial when `i - j <= 3`, where splitting `i - j` further would shrink its value!), or
2. **Split recursively** into optimal pieces with product `dp[i - j]` (giving `j * dp[i - j]`):
   $$\text{dp}[i] = \max_{1 \le j \le \lfloor i / 2 \rfloor} \Big(\max\big(j \cdot (i - j),\; j \cdot \text{dp}[i - j]\big)\Big)$$

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int integerBreak(int n) {
        vector<int> dp(n + 1, 0);
        dp[1] = 1;

        for (int i = 2; i <= n; ++i) {
            for (int j = 1; j <= i / 2; ++j) {
                int noFurtherSplit = j * (i - j);
                int furtherSplit = j * dp[i - j];
                dp[i] = max({dp[i], noFurtherSplit, furtherSplit});
            }
        }

        return dp[n];
    }
};
```

### 3. Detailed Dry Run

**Input:** `n = 8`

- `i = 2`: `j = 1 -> max(1*1, 1*1) = 1`.
- `i = 3`: `j = 1 -> max(1*2, 1*1) = 2`.
- `i = 4`: `j = 1 -> 3`; `j = 2 -> max(2*2, 2*1) = 4` (`dp[4] = 4`).
- `i = 5`: `j = 2 -> max(2*3, 2*2) = 6` (`dp[5] = 6`).
- `i = 6`: `j = 3 -> max(3*3, 3*2) = 9` (`dp[6] = 9`).
- `i = 7`: `j = 3 -> max(3*4, 3*4) = 12` (`dp[7] = 12`).
- `i = 8`: `j = 2 -> 2 * dp[6] = 18`; `j = 3 -> 3 * dp[5] = 18`; `j = 4 -> 4 * dp[4] = 16` (`dp[8] = 18`).

**Final Output:** `18`

### 4. Why This Works

Because `dp[i - j]` already enforces `k >= 2` splits on `i - j`, including `j * (i - j)` captures exact 2-part splits (`k = 2`), while `j * dp[i - j]` captures all `k >= 3` splits.

### 5. Important Edge Cases & Follow-Ups

- **`n = 2` and `n = 3`:** Mandatory `k >= 2` split forces `2 = 1 + 1 -> 1` and `3 = 2 + 1 -> 2`, even though `dp[2] < 2` and `dp[3] < 3`.
- **Follow-up — $O(1)$ Math / Factor-of-3 Property:** Since $e \approx 2.718$ maximizes $x^{n/x}$, breaking `n > 4` into as many `3`s as possible (leaving a final `4 = 2 + 2` rather than `3 + 1` when `n % 3 == 1`) solves the problem in $O(\log n)$ time and $O(1)$ space.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n^2)$ | Evaluates $\lfloor i / 2 \rfloor$ split points for each `i` from `2` to `n`. |
| **Space** | $O(n)$ | Single 1D integer table of size `n + 1`. |

> **Interview Pattern:** Mandatory-Split Knapsack (`max(j * (i - j), j * dp[i - j])`). Always include the unsplit term `i - j` when `dp[x]` can be smaller than `x` for small `x`.
