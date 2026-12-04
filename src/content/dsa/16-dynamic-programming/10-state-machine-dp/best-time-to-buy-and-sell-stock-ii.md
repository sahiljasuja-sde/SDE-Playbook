---
title: Best Time to Buy and Sell Stock II
order: 1084
difficulty: Medium
leetcode: https://leetcode.com/problems/best-time-to-buy-and-sell-stock-ii/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, state-machine, greedy]
subsection: "Dynamic Programming - State Machine DP"
---

# LeetCode 122 — Best Time to Buy and Sell Stock II

**LeetCode:** [Best Time to Buy and Sell Stock II](https://leetcode.com/problems/best-time-to-buy-and-sell-stock-ii/)

## Problem

You are given an integer array `prices` where `prices[i]` is the price of a given stock on the $i$-th day. On each day, you may decide to buy and/or sell the stock. You can only hold **at most one** share of the stock at any time. However, you can buy it then immediately sell it on the **same day**. Find and return *the **maximum** profit you can achieve*.

**Example:**
```text
Input:  prices = {7, 1, 5, 3, 6, 4}
Output: 7
Explanation: Buy on day 2 (1) and sell on day 3 (5) [+4], then buy on day 4 (3) and sell on day 5 (6) [+3] -> total = 7.
```

---

## Optimal Approach: Unlimited-Transaction 2-State Machine ($O(1)$ Space)

### 1. Core Intuition

When **unlimited transactions** are allowed, buying on day `i` transitions from the cumulative `cash` profit earned so far (`prevCash - p`), rather than `0`:
- **`hold`:** Max profit at end of day `i` while holding 1 share:
  $$\text{hold} = \max(\text{hold},\; \text{prevCash} - p)$$
- **`cash`:** Max profit at end of day `i` while holding 0 shares:
  $$\text{cash} = \max(\text{cash},\; \text{prevHold} + p)$$

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int maxProfit(vector<int>& prices) {
        int hold = -prices[0];
        int cash = 0;

        for (size_t i = 1; i < prices.size(); ++i) {
            int p = prices[i];
            int prevHold = hold;
            int prevCash = cash;

            hold = max(prevHold, prevCash - p);
            cash = max(prevCash, prevHold + p);
        }

        return cash;
    }
};
```

### 3. Detailed Dry Run

**Input:** `prices = {7, 1, 5, 3, 6, 4}`

- Init (`i = 0`, `p = 7`): `hold = -7, cash = 0`.
- `i = 1` (`p = 1`): `hold = max(-7, 0 - 1) = -1`, `cash = max(0, -7 + 1) = 0`.
- `i = 2` (`p = 5`): `hold = max(-1, 0 - 5) = -1`, `cash = max(0, -1 + 5) = 4`.
- `i = 3` (`p = 3`): `hold = max(-1, 4 - 3) = 1`, `cash = max(4, -1 + 3) = 4`.
- `i = 4` (`p = 6`): `hold = max(1, 4 - 6) = 1`, `cash = max(4, 1 + 6) = 7`.
- `i = 5` (`p = 4`): `hold = max(1, 7 - 4) = 3`, `cash = max(7, 1 + 4) = 7`.

**Final Output:** `7`

### 4. Why This Works

Every upward price slope `prices[i] > prices[i - 1]` telescopes identically whether summed greedily (`sum max(0, prices[i] - prices[i - 1])`) or tracked via `(hold, cash)` state transitions, and the state machine extends seamlessly when fees or cooldowns are added.

### 5. Important Edge Cases & Follow-Ups

- **Monotonically rising market (`prices = {1, 2, 3, 4, 5}`):** `hold` stays `-1` and `cash` climbs `0 -> 1 -> 2 -> 3 -> 4`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass across `prices`. |
| **Space** | $O(1)$ | Constant scalar registers `hold` and `cash`. |

> **Interview Pattern:** Unlimited-Cycle 2-State Automaton (`hold <-> cash`). Always snapshot `prevHold` and `prevCash` before updating both states simultaneously.
