---
title: Coin Change II
order: 110
subsection: "Dynamic Programming"
difficulty: Medium
leetcode: https://leetcode.com/problems/coin-change-ii/
tags: [dsa, cpp, faang-160, dynamic-programming, arrays]
---

# LeetCode 518 — Coin Change II

**LeetCode:** [Coin Change II](https://leetcode.com/problems/coin-change-ii/)

## Problem

You are given an integer array `coins` representing coins of different denominations and an integer `amount`. Return the **number of combinations** that make up that amount (order of coins does not matter). If that amount cannot be made up, return `0`. You may assume an infinite number of each kind of coin.

**Example:**
```text
Input:  amount = 5, coins = {1, 2, 5}
Output: 4
Explanation: Four unique combinations sum to 5: (5), (2+2+1), (2+1+1+1), and (1+1+1+1+1).
```

---

## Optimal Approach: Coin-Outer, Amount-Inner Unbounded Combination DP

### 1. Core Intuition

Loop nesting order is the critical distinction between **combinations** and **permutations**:
- **Outer loop over `coins`, inner loop over `a = c .. amount`:** Forces coins to be added in fixed canonical coin order (all `1`s first, then `2`s, then `5`s), counting `{1, 2}` once without recounting `{2, 1}`!
- *(By contrast, putting `amount` outside and `coins` inside would count ordered permutations, as in LC 377 Combination Sum IV.)*

Use `vector<unsigned long long> dp(amount + 1, 0)` with `dp[0] = 1` so intermediate unreachable states with huge counts never trigger signed 32-bit overflow before casting to `int`.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int change(int amount, vector<int>& coins) {
        vector<unsigned long long> dp(amount + 1, 0);
        dp[0] = 1;

        for (int c : coins) {
            for (int a = c; a <= amount; ++a) {
                dp[a] += dp[a - c];
            }
        }

        return static_cast<int>(dp[amount]);
    }
};
```

### 3. Detailed Dry Run

**Input:** `amount = 5`, `coins = {1, 2, 5}`

- Init: `dp = {1, 0, 0, 0, 0, 0}`.
- After `c = 1`: `dp = {1, 1, 1, 1, 1, 1}`.
- After `c = 2`: `dp = {1, 1, 2, 2, 3, 3}`.
- After `c = 5`: `dp[5] += dp[0]` $\rightarrow$ `dp = {1, 1, 2, 2, 3, 4}`.
- Returns `4`.

**Final Output:** `4`

### 4. Why This Works

Processing one coin denomination completely across `a = c .. amount` before introducing the next coin enforces a canonical ordering on coin usage, preventing permutation double-counting.

### 5. Important Edge Cases & Follow-Ups

- **`amount == 0`:** Returns `1` (the empty multiset `{}` sums to `0`).
- **Intermediate overflow protection:** Using `unsigned long long` prevents signed integer overflow UB on intermediate sub-sums that cannot reach `amount` (a well-known edge case in LC 518).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(N \cdot S)$ | Nested loop over $N$ coins and up to $S = \text{amount}$ sums. |
| **Space** | $O(S)$ | 1D DP table of length `amount + 1`. |

> **Interview Pattern:** Loop-Order Combination vs. Permutation Rule — **Coins outer** = Unordered Combinations (LC 518); **Amount outer** = Ordered Permutations (LC 377).
