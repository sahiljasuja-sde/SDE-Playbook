---
title: Guess Number Higher or Lower II
order: 1081
difficulty: Medium
leetcode: https://leetcode.com/problems/guess-number-higher-or-lower-ii/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, interval-dp, minimax]
subsection: "Dynamic Programming - Interval and Matrix Chain DP"
---

# LeetCode 375 — Guess Number Higher or Lower II

**LeetCode:** [Guess Number Higher or Lower II](https://leetcode.com/problems/guess-number-higher-or-lower-ii/)

## Problem

A secret integer is chosen from `1` to `n`. Whenever you guess a number `x` and it is incorrect, you pay `x` dollars and learn whether the secret number is strictly higher or strictly lower than `x`. Assuming you follow an optimal strategy, return the minimum dollar amount needed to guarantee finding the secret number regardless of which number was picked.

**Example:**
```text
Input:  n = 10
Output: 16
Explanation: Guess 7 first ($7): if lower, guess 3 ($3) -> 5 ($5) [max $15];
             if higher, guess 9 ($9) -> 8 or 10 [max $7 + $9 = $16]. Guaranteed worst case = $16.
```

---

## Optimal Approach: Minimax Binary-Decision Interval DP ($O(n^3)$)

### 1. Core Intuition

Let `dp[l][r]` be the minimum guaranteed worst-case cost to locate a secret number known to lie inside `[l, r]`:
- **Base cases:** `dp[l][l] = 0` (only one candidate left, zero cost) and `dp[l][r] = 0` whenever `l > r`.
- **Minimax transition:** Guessing `x` (`l <= x <= r`) costs `x` dollars and branches into either `[l, x - 1]` or `[x + 1, r]`. An adversary forces the **expensive** branch (`max(dp[l][x - 1], dp[x + 1][r])`), while you choose `x` to **minimize** that worst-case cost:
  $$\text{dp}[l][r] = \min_{l \le x \le r} \Big(x + \max\big(\text{dp}[l][x - 1],\; \text{dp}[x + 1][r]\big)\Big)$$
- **Pruning optimization:** Because numbers on the right side carry larger penalties, the optimal first guess `x` always lies in the upper half `[l + (r - l) / 2, r]`, halving inner-loop work.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

class Solution {
public:
    int getMoneyAmount(int n) {
        vector<vector<int>> dp(n + 2, vector<int>(n + 2, 0));

        for (int len = 2; len <= n; ++len) {
            for (int l = 1; l + len - 1 <= n; ++l) {
                int r = l + len - 1;
                int minWorstCase = INT_MAX;

                // Optimal pivot always resides in the upper half of [l, r]
                for (int x = l + (r - l) / 2; x <= r; ++x) {
                    int cost = x + max(dp[l][x - 1], dp[x + 1][r]);
                    minWorstCase = min(minWorstCase, cost);
                }
                dp[l][r] = minWorstCase;
            }
        }

        return dp[1][n];
    }
};
```

### 3. Detailed Dry Run

**Input:** `n = 4`

- `len = 2`:
  - `dp[1][2]`: `x = 1 -> 1 + 0 = 1`; `x = 2 -> 2 + 0 = 2` $\rightarrow$ `dp[1][2] = 1`.
  - `dp[2][3] = 2`, `dp[3][4] = 3`.
- `len = 3`:
  - `dp[1][3]`: `x = 2 -> 2 + max(dp[1][1], dp[3][3]) = 2`; `x = 3 -> 3 + dp[1][2] = 4` $\rightarrow$ `dp[1][3] = 2`.
  - `dp[2][4]`: `x = 3 -> 3 + max(0, 0) = 3`; `x = 4 -> 4 + dp[2][3] = 6` $\rightarrow$ `dp[2][4] = 3`.
- `len = 4` (`[1, 4]`):
  - `x = 2`: `2 + max(dp[1][1] (0), dp[3][4] (3)) = 5`.
  - `x = 3`: `3 + max(dp[1][2] (1), dp[4][4] (0)) = 4`.
  - `x = 4`: `4 + max(dp[1][3] (2), 0) = 6`.
- `dp[1][4] = 4`.

**Final Output:** `4`

### 4. Why This Works

Padding `dp` to `(n + 2) x (n + 2)` allows `dp[x + 1][r]` to safely read `0` when `x == r` without conditional boundary checks.

### 5. Important Edge Cases & Follow-Ups

- **`n == 1`:** Loop `len = 2 <= 1` skips and returns `dp[1][1] = 0`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n^3)$ | $O(n^2)$ intervals `[l, r]` each evaluating up to $O(n / 2)$ candidate pivots `x`. |
| **Space** | $O(n^2)$ | Stores the `(n + 2) x (n + 2)` minimax table `dp`. |

> **Interview Pattern:** Adversarial Minimax Interval DP (`dp[l][r] = min_x (x + max(dp[l][x - 1], dp[x + 1][r]))`).
