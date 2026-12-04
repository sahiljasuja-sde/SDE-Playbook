---
title: Coin Change
order: 109
subsection: "Dynamic Programming"
difficulty: Medium
leetcode: https://leetcode.com/problems/coin-change/
tags: [dsa, cpp, faang-160, dynamic-programming, bfs, arrays]
---

# LeetCode 322 — Coin Change

**LeetCode:** [Coin Change](https://leetcode.com/problems/coin-change/)

## Problem

You are given an integer array `coins` representing coins of different denominations and an integer `amount` representing a total amount of money. Return the **fewest number of coins** that you need to make up that amount. If that amount of money cannot be made up by any combination of the coins, return `-1`. You have an infinite number of each kind of coin.

**Example:**
```text
Input:  coins = {1, 2, 5}, amount = 11
Output: 3
Explanation: 11 = 5 + 5 + 1 uses 3 coins, the minimum possible.
```

---

## Optimal Approach: Unbounded Knapsack Minimum-Coins 1D DP

### 1. Core Intuition

Greedy selection fails on arbitrary denominations (e.g., `coins = {1, 3, 4}, amount = 6` $\rightarrow$ greedy picks `4 + 1 + 1 = 3` coins instead of optimal `3 + 3 = 2` coins). Instead, build the minimum coin count `dp[a]` for every target sum `a` from `1` to `amount`:
1. Initialize `vector<int> dp(amount + 1, amount + 1)` (using `amount + 1` as infinity to prevent `dp[a - c] + 1` integer overflow) and `dp[0] = 0`.
2. For each amount `a` from `1` to `amount`:
   - For each denomination `c` in `coins`:
     - If `c <= a`, update `dp[a] = min(dp[a], dp[a - c] + 1)`.
3. Return `dp[amount] > amount ? -1 : dp[amount]`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int coinChange(vector<int>& coins, int amount) {
        int inf = amount + 1;
        vector<int> dp(amount + 1, inf);
        dp[0] = 0;

        for (int a = 1; a <= amount; ++a) {
            for (int c : coins) {
                if (c <= a) {
                    dp[a] = min(dp[a], dp[a - c] + 1);
                }
            }
        }

        return (dp[amount] > amount) ? -1 : dp[amount];
    }
};
```

### 3. Detailed Dry Run

**Input:** `coins = {1, 2, 5}`, `amount = 6` (`inf = 7`)

- `dp[0] = 0`
- `dp[1] = min(7, dp[0] + 1) = 1`
- `dp[2] = min(dp[1] + 1, dp[0] + 1) = 1`
- `dp[3] = min(dp[2] + 1, dp[1] + 1) = 2`
- `dp[4] = min(dp[3] + 1, dp[2] + 1) = 2`
- `dp[5] = min(dp[4] + 1, dp[3] + 1, dp[0] + 1) = 1`
- `dp[6] = min(dp[5] + 1, dp[4] + 1, dp[1] + 1) = 2` (`5 + 1`).

**Final Output:** `2`

### 4. Why This Works

Using `amount + 1` instead of `INT_MAX` avoids signed integer overflow when evaluating `dp[a - c] + 1` on unreachable sub-amounts while still exceeding the worst-case valid coin count (`amount` coins of denomination `1`).

### 5. Important Edge Cases & Follow-Ups

- **`amount == 0`:** Returns `0` immediately (`dp[0] = 0`).
- **Impossible target (`coins = {2}, amount = 3`):** `dp[3]` stays `4 > 3`, returning `-1`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(S \cdot N)$ | Evaluates $N$ coin transitions for each sum `1 .. S` ($S = \text{amount}$, $N = \text{coins.size()}$). |
| **Space** | $O(S)$ | 1D DP array of size `amount + 1`. |

> **Interview Pattern:** Unbounded Minimum-Cost Knapsack (`dp[a] = min(dp[a], dp[a - c] + 1)` with `inf = amount + 1`). Never initialize `dp` with `INT_MAX` if you add `+ 1` without guarding.
