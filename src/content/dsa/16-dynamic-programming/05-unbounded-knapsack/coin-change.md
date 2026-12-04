---
title: Coin Change
order: 16
difficulty: Medium
leetcode: https://leetcode.com/problems/coin-change/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, unbounded-knapsack]
subsection: "Dynamic Programming - Unbounded Knapsack"
---

# LeetCode 322 — Coin Change

**LeetCode:** [Coin Change](https://leetcode.com/problems/coin-change/)

## Problem

You are given an integer array `coins` representing coins of different denominations and an integer `amount` representing a total amount of money. Return *the fewest number of coins that you need to make up that amount*. If that amount of money cannot be made up by any combination of the coins, return `-1`. You may assume that you have an **infinite number of each kind of coin**.

**Example:**
```text
Input:  coins = {1, 2, 5}, amount = 11
Output: 3
Explanation: 11 = 5 + 5 + 1 uses the minimum possible 3 coins.
```

---

## Optimal Approach: Forward-Sweep 1D Unbounded Knapsack ($O(\text{Amount})$ Space)

### 1. Core Intuition

Because each denomination `c` has **unlimited supply**, sweep capacity `w` **forward** from `c` up to `amount` so newly updated states `dp[w - c]` can be reused multiple times within the same coin pass:
$$\text{dp}[w] = \min(\text{dp}[w],\; 1 + \text{dp}[w - c])$$
Initialize `vector<int> dp(amount + 1, amount + 1)` with `dp[0] = 0` (using `amount + 1` as a safe infinity sentinel that never overflows on `+ 1`).

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int coinChange(vector<int>& coins, int amount) {
        vector<int> dp(amount + 1, amount + 1);
        dp[0] = 0;

        for (int c : coins) {
            for (int w = c; w <= amount; ++w) {
                dp[w] = min(dp[w], 1 + dp[w - c]);
            }
        }

        return dp[amount] > amount ? -1 : dp[amount];
    }
};
```

### 3. Detailed Dry Run

**Input:** `coins = {1, 2, 5}`, `amount = 11` (`INF = 12`)

- Init: `dp = {0, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12}`.
- `c = 1`: `dp = {0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11}`.
- `c = 2`: `dp = {0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6}`.
- `c = 5`:
  - `w = 5`: `min(3, 1 + dp[0]) = 1`
  - `w = 6`: `min(3, 1 + dp[1]) = 2`
  - `w = 7`: `min(4, 1 + dp[2]) = 2`
  - `w = 10`: `min(5, 1 + dp[5]) = 2`
  - `w = 11`: `min(6, 1 + dp[6]) = 3`.

**Final Output:** `3`

### 4. Why This Works

Sweeping `w` in increasing order (`c -> amount`) allows `dp[w - c]` to already incorporate earlier copies of `c`, modeling unbounded supply in $O(\text{amount})$ space without an inner multiplicity loop.

### 5. Important Edge Cases & Follow-Ups

- **`amount == 0`:** Loop runs 0 times and returns `dp[0] = 0`.
- **Unreachable target (`coins = {2}, amount = 3`):** `dp[3]` remains `amount + 1 = 4`, returning `-1`.
- **Coin larger than `amount` (`coins = {10}, amount = 3`):** Inner loop `w = 10; w <= 3` skips safely without out-of-bounds indexing.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(C \cdot \text{amount})$ | Evaluates up to `amount` states for each of the $C$ coin denominations. |
| **Space** | $O(\text{amount})$ | Single 1D integer table of size `amount + 1`. |

> **Interview Pattern:** Unbounded Knapsack Minimization (`for c : coins: for w = c .. amount: dp[w] = min(dp[w], 1 + dp[w - c])`). Sweep capacity **forward** for unlimited items (unlike 0/1 Knapsack's backward sweep).
