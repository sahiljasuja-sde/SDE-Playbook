---
title: Min Cost Climbing Stairs
order: 1003
difficulty: Easy
leetcode: https://leetcode.com/problems/min-cost-climbing-stairs/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, fibonacci]
subsection: "Dynamic Programming - Fibonacci and 1D Sequences"
---

# LeetCode 746 — Min Cost Climbing Stairs

**LeetCode:** [Min Cost Climbing Stairs](https://leetcode.com/problems/min-cost-climbing-stairs/)

## Problem

You are given an integer array `cost` where `cost[i]` is the cost of the $i$-th step on a staircase. Once you pay the cost, you can either climb one or two steps. You can either start from the step with index `0`, or the step with index `1`. Return the **minimum cost to reach the top of the floor** (index `n`, one past the last element).

**Example:**
```text
Input:  cost = {10, 15, 20}
Output: 15
Explanation: Start at index 1, pay 15, and climb two steps directly to the top (index 3).
```

---

## Optimal Approach: Minimum-Cost 2-Step Lookback DP ($O(1)$ Space)

### 1. Core Intuition

Let `dp[i]` denote the minimum total cost to arrive at position `i` (`0 <= i <= n`, where `n` is the top floor beyond `cost[n - 1]`):
- **Base cases:** Since starting at index `0` or index `1` is free before paying to step off them, `dp[0] = 0` and `dp[1] = 0`.
- **Transition (`2 <= i <= n`):** You reach `i` either by paying `cost[i - 1]` at step `i - 1` or paying `cost[i - 2]` at step `i - 2`:
  $$\text{dp}[i] = \min(\text{dp}[i - 1] + \text{cost}[i - 1],\; \text{dp}[i - 2] + \text{cost}[i - 2])$$

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int minCostClimbingStairs(vector<int>& cost) {
        int n = static_cast<int>(cost.size());
        int prev2 = 0; // dp[0]
        int prev1 = 0; // dp[1]

        for (int i = 2; i <= n; ++i) {
            int curr = min(prev1 + cost[i - 1], prev2 + cost[i - 2]);
            prev2 = prev1;
            prev1 = curr;
        }

        return prev1;
    }
};
```

### 3. Detailed Dry Run

**Input:** `cost = {1, 100, 1, 1, 1, 100, 1, 1, 100, 1}` (`n = 10`)

- `i = 2`: `min(0 + 100, 0 + 1) = 1` (`prev2 = 0, prev1 = 1`).
- `i = 3`: `min(1 + 1, 0 + 100) = 2` (`prev2 = 1, prev1 = 2`).
- `i = 4`: `min(2 + 1, 1 + 1) = 2` (`prev2 = 2, prev1 = 2`).
- `i = 5`: `min(2 + 1, 2 + 1) = 3` (`prev2 = 2, prev1 = 3`).
- `i = 6`: `min(3 + 100, 2 + 1) = 3` (`prev2 = 3, prev1 = 3`).
- `i = 7`: `min(3 + 1, 3 + 100) = 4` (`prev2 = 3, prev1 = 4`).
- `i = 8`: `min(4 + 1, 3 + 1) = 4` (`prev2 = 4, prev1 = 4`).
- `i = 9`: `min(4 + 100, 4 + 1) = 5` (`prev2 = 4, prev1 = 5`).
- `i = 10`: `min(5 + 1, 4 + 100) = 6` (`prev2 = 5, prev1 = 6`).

**Final Output:** `6`

### 4. Why This Works

Defining `dp[i]` as the cost *to arrive at* index `i` (with `dp[0] = dp[1] = 0`) unifies the free starting choice and the target destination `dp[n]` without needing `min(dp[n - 1], dp[n - 2])` post-processing.

### 5. Important Edge Cases & Follow-Ups

- **Two steps (`cost = {10, 15}`):** Loop runs once for `i = 2`, returning `min(15, 10) = 10`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass up to `n`. |
| **Space** | $O(1)$ | Uses only two rolling variables (`prev2`, `prev1`). |

> **Interview Pattern:** Weighted Fibonacci Minimization (`curr = min(prev1 + cost[i - 1], prev2 + cost[i - 2])`).
