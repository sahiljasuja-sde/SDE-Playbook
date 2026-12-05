---
title: Profitable Schemes
order: 1031
difficulty: Hard
leetcode: https://leetcode.com/problems/profitable-schemes/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, knapsack]
subsection: "Dynamic Programming - 0/1 Knapsack and Subset Sum"
---

# LeetCode 879 — Profitable Schemes

**LeetCode:** [Profitable Schemes](https://leetcode.com/problems/profitable-schemes/)

## Problem

There is a group of `n` members, and a list of various crimes they could commit. The $i$-th crime generates a `profit[i]` and requires `group[i]` members to participate in it. A profitable scheme is any subset of these crimes that generates **at least `minProfit`** profit, and the total number of members participating in that subset of crimes is **at most `n`**. Return the number of schemes that can be chosen **modulo $10^9 + 7$**.

**Example:**
```text
Input:  n = 5, minProfit = 3, group = {2, 2}, profit = {2, 3}
Output: 2
Explanation: Either commit crime 1 alone (2 members, profit 3) or both crimes 0 and 1 (4 members, profit 5).
```

---

## Optimal Approach: Clamped-Profit 2D 0/1 Knapsack ($O(n \cdot \text{minProfit})$ Space)

### 1. Core Intuition

Two simultaneous constraints govern each crime `(g = group[i], p = profit[i])`:
- **Upper-bounded member budget (`<= n`):** `m` ranges over `0 .. n`.
- **Lower-bounded profit target (`>= minProfit`):** Once cumulative profit reaches or exceeds `minProfit`, any extra profit is functionally identical—so **clamp** the profit dimension at `minProfit` via `nextP = min(minProfit, j + p)`!

Seed `dp[m][0] = 1` for all `0 <= m <= n` (representing the empty scheme with `0` profit using at most `m` members), and sweep `m` (`n -> g`) and `j` (`minProfit -> 0`) backward:
$$\text{dp}[m][\min(\text{minProfit},\; j + p)] = \Big(\text{dp}[m][\min(\text{minProfit},\; j + p)] + \text{dp}[m - g][j]\Big) \bmod (10^9 + 7)$$

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int profitableSchemes(int n, int minProfit, vector<int>& group, vector<int>& profit) {
        constexpr int MOD = 1'000'000'007;
        vector<vector<int>> dp(n + 1, vector<int>(minProfit + 1, 0));

        // Base case: 1 empty scheme (0 profit) fits within any member cap m in [0, n]
        for (int m = 0; m <= n; ++m) {
            dp[m][0] = 1;
        }

        for (size_t i = 0; i < group.size(); ++i) {
            int g = group[i];
            int p = profit[i];

            for (int m = n; m >= g; --m) {
                for (int j = minProfit; j >= 0; --j) {
                    int nextP = min(minProfit, j + p);
                    dp[m][nextP] = (dp[m][nextP] + dp[m - g][j]) % MOD;
                }
            }
        }

        return dp[n][minProfit];
    }
};
```

### 3. Detailed Dry Run

**Input:** `n = 5, minProfit = 3, group = {2, 2}, profit = {2, 3}`

- Init: `dp[0..5][0] = 1`.
- Crime 0 (`g = 2, p = 2`):
  - For `m = 5..2`, `j = 0` transitions to `nextP = 2` $\rightarrow$ `dp[2..5][2] = 1`.
- Crime 1 (`g = 2, p = 3`):
  - For `m = 5`: `j = 2 -> nextP = 3` (`+1`) and `j = 0 -> nextP = 3` (`+1`) $\rightarrow$ `dp[5][3] = 2`.
- Returns `dp[5][3] = 2`.

**Final Output:** `2`

### 4. Why This Works

Clamping `j + p` to `minProfit` collapses the unbounded profit axis `[minProfit, sum(profit)]` into a single terminal bucket `minProfit`, while initializing `dp[0..n][0] = 1` automatically accumulates schemes across all valid member totals `<= n` into `dp[n][minProfit]`.

### 5. Important Edge Cases & Follow-Ups

- **`minProfit == 0`:** The empty scheme itself has `0 >= 0` profit, and `dp[n][0]` starts at `1` and counts every subset of crimes fitting within `n` members.
- **Zero-profit crime (`p == 0`):** Sweeping `j` downward (`minProfit -> 0`) ensures `j = 0` adds `dp[m - g][0]` into `dp[m][0]` without double-counting `dp[m][0]` in the same item pass.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(K \cdot n \cdot \text{minProfit})$ | Evaluates `(n + 1) * (minProfit + 1)` transitions for each of the $K$ crimes. |
| **Space** | $O(n \cdot \text{minProfit})$ | 2D table of size `(n + 1) x (minProfit + 1)`. |

> **Interview Pattern:** At-Least Threshold Clamping (`nextState = min(TARGET, cur + gain)`). Reduces unbounded "at least $T$" knapsack states to exact size $T + 1$.
