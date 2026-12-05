---
title: Perfect Squares
order: 1039
difficulty: Medium
leetcode: https://leetcode.com/problems/perfect-squares/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, unbounded-knapsack, math]
subsection: "Dynamic Programming - Unbounded Knapsack"
---

# LeetCode 279 — Perfect Squares

**LeetCode:** [Perfect Squares](https://leetcode.com/problems/perfect-squares/)

## Problem

Given an integer `n`, return *the least number of perfect square numbers that sum to `n`*. A **perfect square** is an integer that is the square of an integer (for example, `1`, `4`, `9`, and `16` are perfect squares while `3` and `11` are not).

**Example:**
```text
Input:  n = 12
Output: 3
Explanation: 12 = 4 + 4 + 4 uses 3 perfect squares (fewer than 9 + 1 + 1 + 1).
```

---

## Optimal Approach: Square-Denomination Unbounded Knapsack ($O(n)$ Space)

### 1. Core Intuition

Treat all perfect squares $s^2 \le n$ (`1, 4, 9, 16, ...`) as infinite-supply coin denominations and solve for minimum coins summing to target `n`:
$$\text{dp}[w] = \min(\text{dp}[w],\; 1 + \text{dp}[w - s^2]), \quad \text{dp}[0] = 0$$

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int numSquares(int n) {
        vector<int> dp(n + 1, n);
        dp[0] = 0;

        for (int s = 1; s * s <= n; ++s) {
            int sq = s * s;
            for (int w = sq; w <= n; ++w) {
                dp[w] = min(dp[w], 1 + dp[w - sq]);
            }
        }

        return dp[n];
    }
};
```

### 3. Detailed Dry Run

**Input:** `n = 12`

- Init: `dp[0] = 0`, `dp[1..12] = 12`.
- `sq = 1`: `dp = {0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12}`.
- `sq = 4`: `dp[4] = 1, dp[8] = 2, dp[12] = 3` (`dp = {0, 1, 2, 3, 1, 2, 3, 4, 2, 3, 4, 5, 3}`).
- `sq = 9`: `dp[9] = 1, dp[10] = 2, dp[11] = 3, dp[12] = min(3, 1 + dp[3]) = 3`.

**Final Output:** `3`

### 4. Why This Works

Since `1 = 1^2` is always the first square denomination, every positive integer `n` is guaranteed to be reachable in at most `n` squares (`dp(n + 1, n)` is a tight upper bound).

### 5. Important Edge Cases & Follow-Ups

- **`n` is itself a perfect square (`n = 16`):** `sq = 16` sets `dp[16] = 1 + dp[0] = 1`.
- **Follow-up — $O(\sqrt{n})$ Number Theory (Lagrange's Four-Square & Legendre's Three-Square Theorems):** Every positive integer is a sum of at most 4 squares; answer is `1` if `n` is a square, `4` if $n = 4^a(8b + 7)$, `2` if $n = a^2 + b^2$ for some $a, b \ge 1$, and `3` otherwise.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \sqrt{n})$ | Iterates over $\lfloor \sqrt{n} \rfloor$ square denominations across capacity `1 .. n`. |
| **Space** | $O(n)$ | Single 1D integer table of size `n + 1`. |

> **Interview Pattern:** Implicit-Coin Unbounded Knapsack (generate denominations `{1, 4, 9, ..., s^2 <= n}` on the fly).
