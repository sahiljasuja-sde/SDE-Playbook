---
title: Best Time to Buy and Sell Stock
order: 1083
difficulty: Easy
leetcode: https://leetcode.com/problems/best-time-to-buy-and-sell-stock/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, state-machine, greedy]
subsection: "Dynamic Programming - State Machine DP"
---

# LeetCode 121 — Best Time to Buy and Sell Stock

**LeetCode:** [Best Time to Buy and Sell Stock](https://leetcode.com/problems/best-time-to-buy-and-sell-stock/)

## Problem

You are given an array `prices` where `prices[i]` is the price of a given stock on the $i$-th day. You want to maximize your profit by choosing a **single day** to buy one stock and choosing a **different day in the future** to sell that stock. Return *the maximum profit you can achieve from this transaction*. If you cannot achieve any profit, return `0`.

**Example:**
```text
Input:  prices = {7, 1, 5, 3, 6, 4}
Output: 5
Explanation: Buy on day 2 (price = 1) and sell on day 5 (price = 6), profit = 6 - 1 = 5.
```

---

## Optimal Approach: Single-Transaction 2-State Machine ($O(1)$ Space)

### 1. Core Intuition

Modeling this problem as a **2-state finite automaton** establishes the exact template for every stock-trading DP problem:
- **`hold`:** Maximum profit after completing at most 1 buy (`-prices[buyDay]`), initialized to `INT_MIN`.
- **`cash` (sold):** Maximum profit after completing at most 1 buy-and-sell cycle, initialized to `0`.

On each day with price `p`:
$$\text{hold} = \max(\text{hold},\; -p), \qquad \text{cash} = \max(\text{cash},\; \text{hold} + p)$$
Notice that `hold = max(hold, -p)` is algebraically identical to `-minPriceSoFar`, while `hold + p` computes `p - minPriceSoFar`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

class Solution {
public:
    int maxProfit(vector<int>& prices) {
        int hold = INT_MIN;
        int cash = 0;

        for (int p : prices) {
            hold = max(hold, -p);
            cash = max(cash, hold + p);
        }

        return cash;
    }
};
```

### 3. Detailed Dry Run

**Input:** `prices = {7, 1, 5, 3, 6, 4}`

- Init: `hold = INT_MIN, cash = 0`.
- `p = 7`: `hold = -7, cash = max(0, -7 + 7) = 0`.
- `p = 1`: `hold = max(-7, -1) = -1, cash = 0`.
- `p = 5`: `hold = -1, cash = max(0, -1 + 5) = 4`.
- `p = 3`: `hold = -1, cash = max(4, -1 + 3) = 4`.
- `p = 6`: `hold = -1, cash = max(4, -1 + 6) = 5`.
- `p = 4`: `hold = -1, cash = max(5, -1 + 4) = 5`.

**Final Output:** `5`

### 4. Why This Works

Because at most one transaction is permitted, entering `hold` always transitions from `0` initial capital (`0 - p = -p`), preventing a second buy after `cash` becomes positive.

### 5. Important Edge Cases & Follow-Ups

- **Strictly decreasing prices (`prices = {7, 6, 4, 3, 1}`):** `cash` stays `0`, never forcing a negative-profit trade.
- **Single day (`prices = {5}`):** `hold = -5, cash = 0`, returns `0`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass over `prices`. |
| **Space** | $O(1)$ | Tracks only two scalar state registers (`hold`, `cash`). |

> **Interview Pattern:** 1-Transaction State Machine (`hold = max(hold, -p)`, `cash = max(cash, hold + p)`). Generalizes directly to $k$ transactions by chaining `hold_t` and `cash_t`.
