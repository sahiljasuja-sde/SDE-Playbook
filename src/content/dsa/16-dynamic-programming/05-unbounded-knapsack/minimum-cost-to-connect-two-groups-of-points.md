---
title: Minimum Cost to Connect Two Groups of Points
order: 1044
difficulty: Hard
leetcode: https://leetcode.com/problems/minimum-cost-to-connect-two-groups-of-points/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, bitmask, unbounded-knapsack]
subsection: "Dynamic Programming - Unbounded Knapsack"
---

# LeetCode 1595 — Minimum Cost to Connect Two Groups of Points

**LeetCode:** [Minimum Cost to Connect Two Groups of Points](https://leetcode.com/problems/minimum-cost-to-connect-two-groups-of-points/)

## Problem

You are given two groups of points where the first group has `size1` points, the second group has `size2` points, and `size1 >= size2`. The `cost` of the connection between any two points are given in an `size1 x size2` matrix where `cost[i][j]` is the cost of connecting point `i` of the first group and point `j` of the second group. The groups are connected if **each point in both groups is connected to one or more points in the opposite group**. Return *the minimum cost it takes to connect the two groups*.

**Example:**
```text
Input:  cost = {{15, 96}, {36, 2}}
Output: 17
Explanation: Connect (0, 0) for 15 and (1, 1) for 2 -> total cost = 17.
```

---

## Optimal Approach: Row-by-Row Bitmask DP + Minimum-Edge Closure ($O(2^{\text{size}_2})$ Space)

### 1. Core Intuition

Since `1 <= size2 <= size1 <= 12`, represent the subset of **Group-2 points already connected** by a `size2`-bit integer `mask` (`0 <= mask < (1 << size2)`):
1. Precompute `minCost2[j] = min_{0 <= i < size1} cost[i][j]` — the cheapest edge available to connect Group-2 point `j` to *some* Group-1 point.
2. Process Group-1 points row by row (`i = 0 .. size1 - 1`): each Group-1 point `i` must connect to **at least one** Group-2 point `j in [0, size2 - 1]`:
   $$\text{nextDp}[\text{mask} \mathbin{|} (1 \ll j)] = \min\big(\text{nextDp}[\text{mask} \mathbin{|} (1 \ll j)],\; \text{dp}[\text{mask}] + \text{cost}[i][j]\big)$$
3. After all `size1` Group-1 points are satisfied, any Group-2 point `j` whose bit is still `0` in `mask` simply picks its globally cheapest edge `minCost2[j]`:
   $$\text{ans} = \min_{0 \le \text{mask} < 2^{\text{size}_2}} \left(\text{dp}[\text{mask}] + \sum_{j \notin \text{mask}} \text{minCost2}[j]\right)$$

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

class Solution {
public:
    int connectTwoGroups(vector<vector<int>>& cost) {
        int size1 = static_cast<int>(cost.size());
        int size2 = static_cast<int>(cost[0].size());
        int totalMasks = 1 << size2;

        // Minimum cost to connect each Group-2 node j to any Group-1 node
        vector<int> minCost2(size2, INT_MAX);
        for (int j = 0; j < size2; ++j) {
            for (int i = 0; i < size1; ++i) {
                minCost2[j] = min(minCost2[j], cost[i][j]);
            }
        }

        const int INF = 1e9;
        vector<int> dp(totalMasks, INF);
        dp[0] = 0;

        for (int i = 0; i < size1; ++i) {
            vector<int> nextDp(totalMasks, INF);
            for (int mask = 0; mask < totalMasks; ++mask) {
                if (dp[mask] >= INF) {
                    continue;
                }
                for (int j = 0; j < size2; ++j) {
                    int nextMask = mask | (1 << j);
                    nextDp[nextMask] = min(nextDp[nextMask], dp[mask] + cost[i][j]);
                }
            }
            dp = move(nextDp);
        }

        int ans = INF;
        for (int mask = 0; mask < totalMasks; ++mask) {
            if (dp[mask] >= INF) {
                continue;
            }
            int extraCost = 0;
            for (int j = 0; j < size2; ++j) {
                if (!(mask & (1 << j))) {
                    extraCost += minCost2[j];
                }
            }
            ans = min(ans, dp[mask] + extraCost);
        }

        return ans;
    }
};
```

### 3. Detailed Dry Run

**Input:** `cost = {{1, 3, 5}, {4, 1, 1}, {1, 5, 3}}` (`size1 = 3, size2 = 3`)

- `minCost2 = {1, 1, 1}`.
- `i = 0`: `dp[001] = 1, dp[010] = 3, dp[100] = 5`.
- `i = 1`: `dp[011] = 1 + 1 = 2`, `dp[101] = 1 + 1 = 2`, `dp[110] = 3 + 1 = 4`, etc.
- `i = 2`: `dp[011] = 2 + 1 = 3` (Group-1 nodes `0, 2` connect to `0`; Group-1 node `1` connects to `1`).
- Final closure on `mask = 011_2`: node `2` is unconnected, add `minCost2[2] = 1` $\rightarrow$ `3 + 1 = 4`.

**Final Output:** `4`

### 4. Why This Works

Forcing every Group-1 point to pick one edge in `dp` satisfies Group 1, while attaching `minCost2[j]` for every remaining bit `j` satisfies Group 2 with the exact minimum additional edge cost without needing an $O(3^{\text{size}_2})$ submask loop per row.

### 5. Important Edge Cases & Follow-Ups

- **`size1 == 1, size2 == 1` (`cost = {{7}}`):** `dp[1] = 7`, `extraCost = 0`, returns `7`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(\text{size}_1 \cdot \text{size}_2 \cdot 2^{\text{size}_2})$ | Evaluates `size2` transitions per bitmask across `size1` rows ($\le 12 \times 12 \times 4096 \approx 5.9 \times 10^5$ ops). |
| **Space** | $O(2^{\text{size}_2})$ | Maintains two 1D bitmask arrays of size $2^{\text{size}_2}$. |

> **Interview Pattern:** Row-Assignment Bitmask DP + Greedy Minimum-Edge Closure (`dp[mask] + sum_{j not in mask} minCost2[j]`).
