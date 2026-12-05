---
title: Best Time to Buy and Sell Stock with Cooldown
order: 1087
difficulty: Medium
leetcode: https://leetcode.com/problems/best-time-to-buy-and-sell-stock-with-cooldown/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, state-machine]
subsection: "Dynamic Programming - State Machine DP"
---

# LeetCode 309 — Best Time to Buy and Sell Stock with Cooldown

**LeetCode:** [Best Time to Buy and Sell Stock with Cooldown](https://leetcode.com/problems/best-time-to-buy-and-sell-stock-with-cooldown/)

## Problem

You are given an array `prices` where `prices[i]` is the price of a given stock on the $i$-th day. Find the maximum profit you can achieve. You may complete as many transactions as you like (i.e., buy one and sell one share of the stock multiple times) with the following restrictions:
- After you sell your stock, you cannot buy stock on the next day (i.e., **cooldown 1 day**).

**Note:** You may not engage in multiple transactions simultaneously (i.e., you must sell the stock before you buy again).

**Example:**
```text
Input:  prices = {1, 2, 3, 0, 2}
Output: 3
Explanation: Buy on day 1 (1), sell on day 3 (3) [+2], cooldown on day 4,
             buy on day 5 (0) — wait: buy day 1 (1), sell day 2 (2) [+1], cooldown day 3,
             buy day 4 (0), sell day 5 (2) [+2] -> total = 3.
```

---

## Optimal Approach: 3-State Finite Automaton (`hold`, `sold`, `rest`) ($O(1)$ Space)

### 1. Core Intuition

Split the "no stock" status into **two distinct states** so the 1-day cooldown constraint is enforced structurally by graph edges:
1. **`hold`:** Holding a share at the end of today (either kept from yesterday's `hold`, or bought today from yesterday's `rest`):
   $$\text{hold} = \max(\text{prevHold},\; \text{prevRest} - p)$$
2. **`sold`:** Sold a share **today** (must have held yesterday; enters mandatory cooldown tomorrow):
   $$\text{sold} = \text{prevHold} + p$$
3. **`rest`:** Holding 0 shares today **without** selling today (either stayed in `rest`, or exited yesterday's `sold` cooldown):
   $$\text{rest} = \max(\text{prevRest},\; \text{prevSold})$$

At the final day, return `max(sold, rest)`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int maxProfit(vector<int>& prices) {
        int hold = -prices[0];
        int sold = 0;
        int rest = 0;

        for (size_t i = 1; i < prices.size(); ++i) {
            int p = prices[i];
            int prevHold = hold;
            int prevSold = sold;
            int prevRest = rest;

            hold = max(prevHold, prevRest - p);
            sold = prevHold + p;
            rest = max(prevRest, prevSold);
        }

        return max(sold, rest);
    }
};
```

### 3. Detailed Dry Run

**Input:** `prices = {1, 2, 3, 0, 2}`

- Init (`i = 0`, `p = 1`): `hold = -1, sold = 0, rest = 0`.
- `i = 1` (`p = 2`): `hold = max(-1, -2) = -1`, `sold = -1 + 2 = 1`, `rest = max(0, 0) = 0`.
- `i = 2` (`p = 3`): `hold = max(-1, -3) = -1`, `sold = -1 + 3 = 2`, `rest = max(0, 1) = 1`.
- `i = 3` (`p = 0`): `hold = max(-1, 1 - 0) = 1`, `sold = -1 + 0 = -1`, `rest = max(1, 2) = 2`.
- `i = 4` (`p = 2`): `hold = max(1, 2 - 2) = 1`, `sold = 1 + 2 = 3`, `rest = max(2, -1) = 2`.
- `max(sold, rest) = max(3, 2) = 3`.

**Final Output:** `3`

### 4. Why This Works

Because there is **no directed edge from `sold` directly to `hold`**, any profit earned in `sold` on day `i` must pass through `rest` on day `i + 1` before buying again on day `i + 2` or later.

### 5. Important Edge Cases & Follow-Ups

- **Single day (`prices = {4}`):** Loop skips and returns `max(0, 0) = 0`.
- **Follow-up — $C$-day cooldown:** Replace `rest` with a circular buffer `rest[0 .. C]` where buying reads `rest[(i - C) % (C + 1)]`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass across `prices`. |
| **Space** | $O(1)$ | Three scalar state variables (`hold`, `sold`, `rest`). |

> **Interview Pattern:** Cooldown State Splitting (`sold` $\to$ `rest` $\to$ `hold`). Whenever an action imposes a 1-step delay before the next action, split the post-action state into "just acted" and "cooled down".
