---
title: Best Time to Buy and Sell Stock III
order: 1085
difficulty: Hard
leetcode: https://leetcode.com/problems/best-time-to-buy-and-sell-stock-iii/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, state-machine]
subsection: "Dynamic Programming - State Machine DP"
---

# LeetCode 123 — Best Time to Buy and Sell Stock III

**LeetCode:** [Best Time to Buy and Sell Stock III](https://leetcode.com/problems/best-time-to-buy-and-sell-stock-iii/)

## Problem

You are given an array `prices` where `prices[i]` is the price of a given stock on the $i$-th day. Find the maximum profit you can achieve. You may complete **at most two transactions**. **Note:** You may not engage in multiple transactions simultaneously (i.e., you must sell the stock before you buy again).

**Example:**
```text
Input:  prices = {3, 3, 5, 0, 0, 3, 1, 4}
Output: 6
Explanation: Buy on day 4 (0) and sell on day 6 (3) [+3], then buy on day 7 (1) and sell on day 8 (4) [+3] -> total = 6.
```

---

## Optimal Approach: 4-State Transaction Cascade ($O(1)$ Space)

### 1. Core Intuition

Chain **two** sequential `(buy, sell)` stages into four scalar variables representing the best profit after each milestone up to day `i`:
1. **`buy1`:** After 1st buy (`max(buy1, -p)`).
2. **`sell1`:** After 1st sell (`max(sell1, buy1 + p)`).
3. **`buy2`:** After 2nd buy, funded by `sell1` (`max(buy2, sell1 - p)`).
4. **`sell2`:** After 2nd sell (`max(sell2, buy2 + p)`).

Updating in order `buy1 -> sell1 -> buy2 -> sell2` within a single day allows zero-profit same-day round-trips (`-p + p = 0`), meaning `sell2` naturally captures `0`, `1`, or `2` completed transactions!

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

class Solution {
public:
    int maxProfit(vector<int>& prices) {
        int buy1 = INT_MIN;
        int sell1 = 0;
        int buy2 = INT_MIN;
        int sell2 = 0;

        for (int p : prices) {
            buy1 = max(buy1, -p);
            sell1 = max(sell1, buy1 + p);
            buy2 = max(buy2, sell1 - p);
            sell2 = max(sell2, buy2 + p);
        }

        return sell2;
    }
};
```

### 3. Detailed Dry Run

**Input:** `prices = {3, 3, 5, 0, 0, 3, 1, 4}`

- Init: `buy1 = -INF, sell1 = 0, buy2 = -INF, sell2 = 0`.
- `p = 3`: `buy1 = -3, sell1 = 0, buy2 = -3, sell2 = 0`.
- `p = 5`: `buy1 = -3, sell1 = 2, buy2 = -3, sell2 = 2`.
- `p = 0`: `buy1 = 0, sell1 = 2, buy2 = max(-3, 2 - 0) = 2, sell2 = 2`.
- `p = 3`: `buy1 = 0, sell1 = 3, buy2 = 2, sell2 = max(2, 2 + 3) = 5`.
- `p = 1`: `buy1 = 0, sell1 = 3, buy2 = max(2, 3 - 1) = 2, sell2 = 5`.
- `p = 4`: `buy1 = 0, sell1 = 4, buy2 = 2, sell2 = max(5, 2 + 4) = 6`.

**Final Output:** `6`

### 4. Why This Works

Even if `sell1` updates on day `i`, `sell1 - p` equals `(buy1 + p) - p = buy1`, so cascading in-place never gains artificial profit from buying and selling on the same day.

### 5. Important Edge Cases & Follow-Ups

- **Only one profitable trade exists (`prices = {1, 2, 3, 4, 5}`):** `sell1 = 4` cascades cleanly into `sell2 = 4`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single pass updating 4 constants per price. |
| **Space** | $O(1)$ | Four scalar integer variables. |

> **Interview Pattern:** Fixed-Quota State Cascade (`buy1 -> sell1 -> buy2 -> sell2`).
