---
title: Minimum Cost For Tickets
order: 1007
difficulty: Medium
leetcode: https://leetcode.com/problems/minimum-cost-for-tickets/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, arrays]
subsection: "Dynamic Programming - Fibonacci and 1D Sequences"
---

# LeetCode 983 — Minimum Cost For Tickets

**LeetCode:** [Minimum Cost For Tickets](https://leetcode.com/problems/minimum-cost-for-tickets/)

## Problem

You have planned some train traveling one year in advance. The days of the year in which you will travel are given as an integer array `days` (strictly increasing, `1 <= days[i] <= 365`). Train tickets are sold in three different ways:
- a **1-day** pass is sold for `costs[0]` dollars,
- a **7-day** pass is sold for `costs[1]` dollars, and
- a **30-day** pass is sold for `costs[2]` dollars.

Return the **minimum number of dollars you need to travel every day in the given list of `days`**.

**Example:**
```text
Input:  days = {1, 4, 6, 7, 8, 20}, costs = {2, 7, 15}
Output: 11
Explanation: Buy 1-day pass on day 1 ($2), 7-day pass on day 4 covering days 4..10 ($7), and 1-day pass on day 20 ($2) -> $11.
```

---

## Optimal Approach: Calendar-Day Bounded-Lookback DP ($O(D)$ Space)

### 1. Core Intuition

Let `dp[d]` be the minimum cumulative ticket cost needed to cover all scheduled travel days up through calendar day `d` (`0 <= d <= days.back()`):
- **Non-travel day (`d != days[dayIdx]`):** You do not need to buy a ticket on day `d`, so carry forward `dp[d] = dp[d - 1]`.
- **Travel day (`d == days[dayIdx]`):** Day `d` must be covered by a 1-day, 7-day, or 30-day pass ending on or after day `d`:
  $$\text{dp}[d] = \min\Big(\text{dp}[d - 1] + \text{costs}[0],\; \text{dp}[\max(0, d - 7)] + \text{costs}[1],\; \text{dp}[\max(0, d - 30)] + \text{costs}[2]\Big)$$

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int mincostTickets(vector<int>& days, vector<int>& costs) {
        int lastDay = days.back();
        vector<int> dp(lastDay + 1, 0);
        size_t dayIdx = 0;

        for (int d = 1; d <= lastDay; ++d) {
            if (d < days[dayIdx]) {
                dp[d] = dp[d - 1];
            } else {
                int buy1 = dp[d - 1] + costs[0];
                int buy7 = dp[max(0, d - 7)] + costs[1];
                int buy30 = dp[max(0, d - 30)] + costs[2];
                dp[d] = min({buy1, buy7, buy30});
                ++dayIdx;
            }
        }

        return dp[lastDay];
    }
};
```

### 3. Detailed Dry Run

**Input:** `days = {1, 4, 6, 7, 8, 20}`, `costs = {2, 7, 15}`

- `d = 1` (travel): `min(0 + 2, 0 + 7, 0 + 15) = 2`.
- `d = 2, 3` (idle): `dp[2] = dp[3] = 2`.
- `d = 4` (travel): `min(2 + 2, 0 + 7, 0 + 15) = 4`.
- `d = 5` (idle): `dp[5] = 4`.
- `d = 6` (travel): `min(4 + 2, 0 + 7, 0 + 15) = 6`.
- `d = 7` (travel): `min(6 + 2, dp[0] + 7, dp[0] + 15) = 7`.
- `d = 8` (travel): `min(7 + 2, dp[1] + 7, dp[0] + 15) = min(9, 9, 15) = 9`.
- `d = 9 .. 19` (idle): `dp[9..19] = 9`.
- `d = 20` (travel): `min(9 + 2, dp[13] + 7, dp[0] + 15) = min(11, 16, 15) = 11`.

**Final Output:** `11`

### 4. Why This Works

Using `max(0, d - 7)` and `max(0, d - 30)` clamps early-year passes cleanly to `dp[0] = 0`, while advancing `dayIdx` monotonically avoids building an auxiliary `unordered_set` of travel days.

### 5. Important Edge Cases & Follow-Ups

- **30-day pass cheaper than 1-day pass (`costs = {10, 8, 5}`):** `min({buy1, buy7, buy30})` automatically selects `costs[2] = 5` even for a single day.
- **Follow-up — Unbounded year range ($D \gg N$):** Maintain a 30-element circular buffer (`dp[d % 30]`) for $O(1)$ space, or use two sliding queues (`queue<pair<int, int>> last7, last30`) over `days` in $O(N)$ time and $O(1)$ space.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(D)$ | Single pass up to `lastDay = days.back()` ($D \le 365$). |
| **Space** | $O(D)$ | Table `dp` of size `lastDay + 1` (reducible to $O(1)$ using a 30-slot rolling ring buffer). |

> **Interview Pattern:** Fixed-Window Lookback DP (`dp[d - 1]`, `dp[max(0, d - 7)]`, `dp[max(0, d - 30)]`).
