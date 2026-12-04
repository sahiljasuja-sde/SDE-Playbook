---
title: Climbing Stairs
order: 1001
difficulty: Easy
leetcode: https://leetcode.com/problems/climbing-stairs/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, fibonacci]
subsection: "Dynamic Programming - Fibonacci and 1D Sequences"
---

# LeetCode 70 — Climbing Stairs

**LeetCode:** [Climbing Stairs](https://leetcode.com/problems/climbing-stairs/)

## Problem

You are climbing a staircase. It takes `n` steps to reach the top. Each time you can either climb `1` or `2` steps. In how many distinct ways can you climb to the top?

**Example:**
```text
Input:  n = 3
Output: 3
Explanation: Three distinct paths: (1+1+1), (1+2), and (2+1).
```

---

## Optimal Approach: Constant-Transition Rolling Fibonacci DP ($O(1)$ Space)

### 1. Core Intuition

To land on step `i`, your final move must have been either a `1`-step jump from `i - 1` or a `2`-step jump from `i - 2`:
$$\text{dp}[i] = \text{dp}[i - 1] + \text{dp}[i - 2], \quad \text{dp}[0] = 1,\; \text{dp}[1] = 1$$
Because `dp[i]` depends only on the two immediately preceding states, maintain two rolling integers `prev2` (`dp[i - 2]`) and `prev1` (`dp[i - 1]`) in $O(1)$ space.

### 2. Optimal C++ Solution

```cpp
class Solution {
public:
    int climbStairs(int n) {
        if (n <= 1) {
            return 1;
        }

        int prev2 = 1; // ways to reach step 0
        int prev1 = 1; // ways to reach step 1

        for (int i = 2; i <= n; ++i) {
            int curr = prev1 + prev2;
            prev2 = prev1;
            prev1 = curr;
        }

        return prev1;
    }
};
```

### 3. Detailed Dry Run

**Input:** `n = 5`

- Init: `prev2 = 1` (`dp[0]`), `prev1 = 1` (`dp[1]`).
- `i = 2`: `curr = 1 + 1 = 2` (`prev2 = 1, prev1 = 2`).
- `i = 3`: `curr = 2 + 1 = 3` (`prev2 = 2, prev1 = 3`).
- `i = 4`: `curr = 3 + 2 = 5` (`prev2 = 3, prev1 = 5`).
- `i = 5`: `curr = 5 + 3 = 8` (`prev2 = 5, prev1 = 8`).

**Final Output:** `8`

### 4. Why This Works

The sets of paths ending with a `1`-step jump and a `2`-step jump are mutually exclusive and exhaustive, so adding `dp[i - 1] + dp[i - 2]` counts every valid sequence exactly once.

### 5. Important Edge Cases & Follow-Ups

- **`n = 1`:** Early return returns `1` immediately.
- **Follow-up — Up to `k` steps at a time (`1 .. k`):** Maintain a sliding window sum of the last `k` DP values (`dp[i] = 2 * dp[i - 1] - dp[i - k - 1]`) for $O(n)$ time instead of $O(n \cdot k)$.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear loop from `2` to `n`. |
| **Space** | $O(1)$ | Uses only two rolling integer variables (`prev2`, `prev1`). |

> **Interview Pattern:** 1D Constant-Window Fibonacci Recurrence (`curr = prev1 + prev2`). Always compress $O(n)$ 1D tables to $O(1)$ rolling scalars when lookback depth is fixed.
