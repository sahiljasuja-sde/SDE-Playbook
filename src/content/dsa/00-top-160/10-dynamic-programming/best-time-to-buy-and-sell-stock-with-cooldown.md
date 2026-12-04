---
title: Best Time to Buy and Sell Stock with Cooldown
order: 121
subsection: "Dynamic Programming"
difficulty: Medium
leetcode: https://leetcode.com/problems/best-time-to-buy-and-sell-stock-with-cooldown/
tags: [dsa, cpp, faang-160, dynamic-programming, state-machine, arrays]
---

# LeetCode 309 — Best Time to Buy and Sell Stock with Cooldown

**LeetCode:** [Best Time to Buy and Sell Stock with Cooldown](https://leetcode.com/problems/best-time-to-buy-and-sell-stock-with-cooldown/)

## Problem

You are given an array `prices` where `prices[i]` is the price of a given stock on the $i$-th day. Find the **maximum profit** you can achieve. You may complete as many transactions as you like, with the restriction that **after you sell your stock, you cannot buy stock on the next day** (i.e., cooldown 1 day), and you must sell the stock before you buy again.

**Example:**
```text
Input:  prices = {1, 2, 3, 0, 2}
Output: 3
Explanation: Transactions: buy at 1, sell at 2, cooldown at 3, buy at 0, sell at 2 -> profit = (2 - 1) + (2 - 0) = 3.
```

---

## Optimal Approach: 3-State Finite State Machine DP ($O(1)$ Space)

### 1. Core Intuition

At the end of each day `i`, your portfolio sits in one of three mutually exclusive states:
1. **`hold`:** You currently own 1 share—either you already held it yesterday (`hold`), or you were in `rest` yesterday and bought today (`rest - price`).
2. **`sold`:** You just sold your share today—must have transitioned from `hold` yesterday (`hold + price`).
3. **`rest`:** You own 0 shares and did *not* sell today (ready to buy tomorrow)—either you stayed in `rest` (`rest`), or yesterday's `sold` cooldown just expired (`sold`).

Compute each day's new states simultaneously from the previous day's values:
$$\text{nextHold} = \max(\text{hold},\; \text{rest} - \text{price}), \quad \text{nextSold} = \text{hold} + \text{price}, \quad \text{nextRest} = \max(\text{rest},\; \text{sold})$$

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int maxProfit(vector<int>& prices) {
        int hold = -prices[0]; // Bought on day 0
        int sold = 0;          // Impossible to sell before holding, 0 profit
        int rest = 0;          // Idle with no stock

        for (size_t i = 1; i < prices.size(); ++i) {
            int price = prices[i];
            int nextHold = max(hold, rest - price);
            int nextSold = hold + price;
            int nextRest = max(rest, sold);

            hold = nextHold;
            sold = nextSold;
            rest = nextRest;
        }

        return max(sold, rest);
    }
};
```

### 3. Detailed Dry Run

**Input:** `prices = {1, 2, 3, 0, 2}`

- Day 0 (`price = 1`): `hold = -1, sold = 0, rest = 0`.
- Day 1 (`price = 2`): `hold = max(-1, 0 - 2) = -1`, `sold = -1 + 2 = 1`, `rest = max(0, 0) = 0`.
- Day 2 (`price = 3`): `hold = max(-1, 0 - 3) = -1`, `sold = -1 + 3 = 2`, `rest = max(0, 1) = 1`.
- Day 3 (`price = 0`): `hold = max(-1, 1 - 0) = 1`, `sold = -1 + 0 = -1`, `rest = max(1, 2) = 2`.
- Day 4 (`price = 2`): `hold = max(1, 2 - 2) = 1`, `sold = 1 + 2 = 3`, `rest = max(2, -1) = 2`.
- Final profit: `max(sold, rest) = max(3, 2) = 3`.

**Final Output:** `3`

### 4. Why This Works

Explicitly separating `sold` (in mandatory cooldown tomorrow) from `rest` (eligible to buy tomorrow) encodes the 1-day cooldown constraint cleanly into a 3-node state machine with zero extra arrays.

### 5. Important Edge Cases & Follow-Ups

- **Single-day array (`prices = {5}`):** Loop runs 0 times and `max(sold, rest) = max(0, 0) = 0`.
- **Follow-up — Transaction Fee instead of Cooldown (LC 714):** Collapse back to 2 states (`hold = max(hold, cash - price)`, `cash = max(cash, hold + price - fee)`).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass over `prices`. |
| **Space** | $O(1)$ | Tracks only three scalar state variables (`hold`, `sold`, `rest`). |

> **Interview Pattern:** State-Machine Portfolio DP (`hold`, `sold`, `rest`). Draw the 3-state transition diagram first—every stock-trading DP variant becomes a mechanical translation of the edges.
