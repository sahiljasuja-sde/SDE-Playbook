---
title: Climbing Stairs
order: 103
subsection: "Dynamic Programming"
difficulty: Easy
leetcode: https://leetcode.com/problems/climbing-stairs/
tags: [dsa, cpp, faang-160, dynamic-programming, math]
---

# LeetCode 70 — Climbing Stairs

**LeetCode:** [Climbing Stairs](https://leetcode.com/problems/climbing-stairs/)

## Problem

You are climbing a staircase. It takes `n` steps to reach the top. Each time you can either climb `1` or `2` steps. In how many **distinct ways** can you climb to the top?

**Example:**
```text
Input:  n = 3
Output: 3
Explanation: There are three ways to climb to the top: (1+1+1), (1+2), and (2+1).
```

---

## Optimal Approach: Rolling Two-State Fibonacci Dynamic Programming ($O(1)$ Space)

### 1. Core Intuition

To land on step `i`, your final move must have been either a single step from `i - 1` or a double step from `i - 2`:
$$\text{ways}(i) = \text{ways}(i - 1) + \text{ways}(i - 2)$$
with base cases $\text{ways}(0) = 1$ (one empty way to stay at ground) and $\text{ways}(1) = 1$. Since `ways(i)` depends only on the immediately preceding two states, replace the $O(n)$ DP array with two rolling integers `prev2` and `prev1`.

### 2. Optimal C++ Solution

```cpp
class Solution {
public:
    int climbStairs(int n) {
        if (n <= 1) return 1;

        int prev2 = 1; // ways(0)
        int prev1 = 1; // ways(1)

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

**Input:** `n = 4`

- Init: `prev2 = 1` (`ways(0)`), `prev1 = 1` (`ways(1)`).
- `i = 2`: `curr = 1 + 1 = 2` $\rightarrow$ `prev2 = 1, prev1 = 2`.
- `i = 3`: `curr = 2 + 1 = 3` $\rightarrow$ `prev2 = 2, prev1 = 3`.
- `i = 4`: `curr = 3 + 2 = 5` $\rightarrow$ `prev2 = 3, prev1 = 5`.
- Returns `5`.

**Final Output:** `5`

### 4. Why This Works

Distinct step sequences ending at `i - 1` followed by `+1` and sequences ending at `i - 2` followed by `+2` partition all valid paths to step `i` into two disjoint sets without overlap.

### 5. Important Edge Cases & Follow-Ups

- **`n = 1`:** Guarded upfront, returning `1`.
- **Follow-up — Min Cost Climbing Stairs (LC 746):** Same two-state rolling recurrence `curr = cost[i] + min(prev1, prev2)` in $O(n)$ time and $O(1)$ space.
- **Follow-up — $O(\log n)$ time for huge $n$:** Compute the $n$-th Fibonacci number via $2 \times 2$ **Matrix Exponentiation**.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single loop from `2` to `n` executing constant-time additions. |
| **Space** | $O(1)$ | Tracks only the last two Fibonacci states (`prev1` and `prev2`). |

> **Interview Pattern:** Rolling 2-State Linear Recurrence (`curr = prev1 + prev2`). Whenever `dp[i]` depends only on a fixed constant window `dp[i - 1 .. i - k]`, compress $O(n)$ table space to $O(1)$.
