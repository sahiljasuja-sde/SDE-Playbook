---
title: Best Time to Buy and Sell Stock with Transaction Fee
order: 1088
difficulty: Medium
leetcode: https://leetcode.com/problems/best-time-to-buy-and-sell-stock-with-transaction-fee/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, state-machine]
subsection: "Dynamic Programming - State Machine DP"
---

# LeetCode 714 — Best Time to Buy and Sell Stock with Transaction Fee

**LeetCode:** [Best Time to Buy and Sell Stock with Transaction Fee](https://leetcode.com/problems/best-time-to-buy-and-sell-stock-with-transaction-fee/)

## Problem

You are given an array `prices` where `prices[i]` is the price of a given stock on the $i$-th day, and an integer `fee` representing a transaction fee. Find the maximum profit you can achieve. You may complete as many transactions as you like, but you need to pay the transaction fee for each transaction. **Note:** You may not engage in multiple transactions simultaneously (i.e., you must sell the stock before you buy again), and the transaction fee is only charged once for each stock purchase and sale.

**Example:**
```text
Input:  prices = {1, 3, 2, 8, 4, 9}, fee = 2
Output: 8
Explanation: Buy at 1, sell at 8 (8 - 1 - 2 = 5); buy at 4, sell at 9 (9 - 4 - 2 = 3) -> total = 8.
```

---

## Optimal Approach: Fee-Deducted 2-State Machine ($O(1)$ Space)

### 1. Core Intuition

Extend the unlimited-transaction 2-state machine (`hold`, `cash`) by deducting `fee` once per completed round-trip—specifically when closing a position (`sell`):
- **`hold`:** Max profit holding 1 share at end of day `i`:
  $$\text{hold} = \max(\text{prevHold},\; \text{prevCash} - p)$$
- **`cash`:** Max profit holding 0 shares at end of day `i` (paying `fee` upon selling):
  $$\text{cash} = \max(\text{prevCash},\; \text{prevHold} + p - \text{fee})$$

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int maxProfit(vector<int>& prices, int fee) {
        int hold = -prices[0];
        int cash = 0;

        for (size_t i = 1; i < prices.size(); ++i) {
            int p = prices[i];
            int prevHold = hold;
            int prevCash = cash;

            hold = max(prevHold, prevCash - p);
            cash = max(prevCash, prevHold + p - fee);
        }

        return cash;
    }
};
```

### 3. Detailed Dry Run

**Input:** `prices = {1, 3, 2, 8, 4, 9}`, `fee = 2`

- Init (`i = 0`, `p = 1`): `hold = -1, cash = 0`.
- `i = 1` (`p = 3`): `hold = max(-1, 0 - 3) = -1`, `cash = max(0, -1 + 3 - 2) = 0`.
- `i = 2` (`p = 2`): `hold = max(-1, 0 - 2) = -1`, `cash = max(0, -1 + 2 - 2) = 0`.
- `i = 3` (`p = 8`): `hold = max(-1, 0 - 8) = -1`, `cash = max(0, -1 + 8 - 2) = 5`.
- `i = 4` (`p = 4`): `hold = max(-1, 5 - 4) = 1`, `cash = max(5, -1 + 4 - 2) = 5`.
- `i = 5` (`p = 9`): `hold = max(1, 5 - 9) = 1`, `cash = max(5, 1 + 9 - 2) = 8`.

**Final Output:** `8`

### 4. Why This Works

Because `fee >= 0` is subtracted on every `hold -> cash` transition, the DP automatically merges two small swings (e.g., `1 -> 3` and `2 -> 8`) into one continuous hold (`1 -> 8`) whenever the intermediate dip `3 - 2 = 1` is smaller than `fee = 2`.

### 5. Important Edge Cases & Follow-Ups

- **No price swing exceeds `fee` (`prices = {1, 2, 3}, fee = 5`):** `cash` stays `0`, never taking a net-loss trade.
- **Integer overflow prevention:** Deducting `fee` on *sell* (`prevHold + p - fee`) rather than *buy* (`-prices[0] - fee`) avoids potential signed underflow if `prices[0]` and `fee` were near `INT_MAX`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass over `prices`. |
| **Space** | $O(1)$ | Two scalar registers (`hold`, `cash`). |

> **Interview Pattern:** Friction-Adjusted 2-State Automaton (`cash = max(prevCash, prevHold + p - fee)`).
