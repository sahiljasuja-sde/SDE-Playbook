---
title: Best Time to Buy and Sell Stock IV
order: 1086
difficulty: Hard
leetcode: https://leetcode.com/problems/best-time-to-buy-and-sell-stock-iv/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, state-machine]
subsection: "Dynamic Programming - State Machine DP"
---

# LeetCode 188 — Best Time to Buy and Sell Stock IV

**LeetCode:** [Best Time to Buy and Sell Stock IV](https://leetcode.com/problems/best-time-to-buy-and-sell-stock-iv/)

## Problem

You are given an integer array `prices` where `prices[i]` is the price of a given stock on the $i$-th day, and an integer `k`. Find the maximum profit you can achieve. You may complete **at most `k` transactions**: i.e., you may buy at most `k` times and sell at most `k` times. **Note:** You may not engage in multiple transactions simultaneously (i.e., you must sell the stock before you buy again).

**Example:**
```text
Input:  k = 2, prices = {3, 2, 6, 5, 0, 3}
Output: 7
Explanation: Buy on day 2 (2) and sell on day 3 (6) [+4], then buy on day 5 (0) and sell on day 6 (3) [+3] -> total = 7.
```

---

## Optimal Approach: $k$-Stage Cascade DP + Unlimited-Transaction Fast Path ($O(n \cdot k)$)

### 1. Core Intuition

1. **Degenerate-Quota Fast Path (`k >= n / 2`):** Because every profitable transaction spans at least 2 distinct days (one buy day and one sell day), at most $\lfloor n / 2 \rfloor$ non-overlapping profitable trades can ever occur. When `k >= n / 2`, the quota is non-binding—reduce immediately to **Stock II (LC 122)** in $O(n)$ time and $O(1)$ space!
2. **General $k$-Stage Cascade (`k < n / 2`):** Maintain `buy[1 .. k]` (initialized to `INT_MIN`) and `sell[0 .. k]` (initialized to `0`):
   $$\text{buy}[t] = \max(\text{buy}[t],\; \text{sell}[t - 1] - p), \qquad \text{sell}[t] = \max(\text{sell}[t],\; \text{buy}[t] + p)$$

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

class Solution {
public:
    int maxProfit(int k, vector<int>& prices) {
        int n = static_cast<int>(prices.size());
        if (n < 2 || k <= 0) {
            return 0;
        }

        // Fast path: at most n / 2 profitable transactions are physically possible
        if (k >= n / 2) {
            int maxGain = 0;
            for (int i = 1; i < n; ++i) {
                if (prices[i] > prices[i - 1]) {
                    maxGain += prices[i] - prices[i - 1];
                }
            }
            return maxGain;
        }

        vector<int> buy(k + 1, INT_MIN);
        vector<int> sell(k + 1, 0);

        for (int p : prices) {
            for (int t = 1; t <= k; ++t) {
                buy[t] = max(buy[t], sell[t - 1] - p);
                sell[t] = max(sell[t], buy[t] + p);
            }
        }

        return sell[k];
    }
};
```

### 3. Detailed Dry Run

**Input:** `k = 2, prices = {3, 2, 6, 5, 0, 3}` (`n = 6`, `k = 2 < 3`)

- Init: `buy = {-INF, -INF, -INF}`, `sell = {0, 0, 0}`.
- `p = 3`: `buy[1] = -3, sell[1] = 0, buy[2] = -3, sell[2] = 0`.
- `p = 2`: `buy[1] = -2, sell[1] = 0, buy[2] = -2, sell[2] = 0`.
- `p = 6`: `buy[1] = -2, sell[1] = 4, buy[2] = -2, sell[2] = 4`.
- `p = 5`: `buy[1] = -2, sell[1] = 4, buy[2] = -1, sell[2] = 4`.
- `p = 0`: `buy[1] = 0, sell[1] = 4, buy[2] = 4, sell[2] = 4`.
- `p = 3`: `buy[1] = 0, sell[1] = 4, buy[2] = 4, sell[2] = 7`.

**Final Output:** `7`

### 4. Why This Works

Capping effective `k` at `< n / 2` guarantees memory never exceeds $O(n)$ even if a test case passes `k = 10^9` on a small array, while `sell[0] = 0` seeds `buy[1] = max(buy[1], -p)` cleanly.

### 5. Important Edge Cases & Follow-Ups

- **`k == 0` or `prices.size() < 2`:** Guarded at entry and returns `0`.
- **Huge `k` (`k = 1000000, n = 10`):** Handled in $O(n)$ time and $O(1)$ space by `if (k >= n / 2)`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \cdot \min(k, n))$ | $O(n)$ when $k \ge n / 2$; otherwise $k$ transitions per day. |
| **Space** | $O(\min(k, n))$ | Two 1D arrays `buy` and `sell` of size `k + 1` (with `k < n / 2`). |

> **Interview Pattern:** Parameterized $k$-Transaction Cascade + `k >= n / 2` Greedy Fast Path.
