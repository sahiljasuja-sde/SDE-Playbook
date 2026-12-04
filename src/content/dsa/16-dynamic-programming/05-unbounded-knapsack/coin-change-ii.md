---
title: Coin Change II
order: 1038
difficulty: Medium
leetcode: https://leetcode.com/problems/coin-change-ii/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, unbounded-knapsack]
subsection: "Dynamic Programming - Unbounded Knapsack"
---

# LeetCode 518 — Coin Change II

**LeetCode:** [Coin Change II](https://leetcode.com/problems/coin-change-ii/)

## Problem

You are given an integer array `coins` representing coins of different denominations and an integer `amount` representing a total amount of money. Return *the number of combinations that make up that amount*. If that amount of money cannot be made up by any combination of the coins, return `0`. You may assume that you have an infinite number of each kind of coin.

**Example:**
```text
Input:  amount = 5, coins = {1, 2, 5}
Output: 4
Explanation: Four distinct combinations: {5}, {2+2+1}, {2+1+1+1}, {1+1+1+1+1}.
```

---

## Optimal Approach: Coin-Outer / Capacity-Inner Combination Count DP ($O(\text{Amount})$ Space)

### 1. Core Intuition

To count **unordered combinations** (where `{1, 2}` and `{2, 1}` are counted once), enforce a canonical ordering on coins by placing **`coins` in the outer loop** and **`w` in the inner loop**:
- Processing coins one denomination at a time guarantees every constructed sum uses coins strictly in input order (`c_0`, then `c_1`, ..., then `c_{k-1}`), preventing duplicate permutations:
  $$\text{dp}[w] \mathbin{+}= \text{dp}[w - c], \quad \text{dp}[0] = 1$$

### 2. Optimal C++ Solution

```cpp
#include <cstdint>
#include <vector>
using namespace std;

class Solution {
public:
    int change(int amount, vector<int>& coins) {
        vector<uint64_t> dp(amount + 1, 0);
        dp[0] = 1;

        for (int c : coins) {
            for (int w = c; w <= amount; ++w) {
                dp[w] += dp[w - c];
            }
        }

        return static_cast<int>(dp[amount]);
    }
};
```

### 3. Detailed Dry Run

**Input:** `amount = 5, coins = {1, 2, 5}`

- Init: `dp = {1, 0, 0, 0, 0, 0}`.
- `c = 1`: `dp = {1, 1, 1, 1, 1, 1}` (all `1`s).
- `c = 2`: `dp = {1, 1, 2, 2, 3, 3}` (`dp[5]` adds `{2+1+1+1}` and `{2+2+1}`).
- `c = 5`: `dp[5] += dp[0]` $\rightarrow$ `dp[5] = 3 + 1 = 4`.

**Final Output:** `4`

### 4. Why This Works

Loop order determines whether order matters in Unbounded Knapsack:
- **Outer = Coins, Inner = Capacity:** Counts **combinations** (canonical coin order).
- **Outer = Capacity, Inner = Coins:** Counts **permutations** (Combination Sum IV, LC 377).

### 5. Important Edge Cases & Follow-Ups

- **`amount == 0`:** Returns `dp[0] = 1` (one empty combination of zero coins).
- **Intermediate sub-sum overflow:** Some test cases contain unreachable intermediate sums whose combination count exceeds `INT_MAX` before the final answer fits in `int`; `uint64_t` prevents signed overflow undefined behavior.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(C \cdot \text{amount})$ | Evaluates `amount - c + 1` additions per coin denomination. |
| **Space** | $O(\text{amount})$ | Single 1D array of size `amount + 1`. |

> **Interview Pattern:** Unbounded Combination Count (`Outer = Items, Inner = Capacity`). Always contrast this loop order against Combination Sum IV (`Outer = Capacity, Inner = Items`).
