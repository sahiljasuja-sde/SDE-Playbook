---
title: Burst Balloons
order: 1075
difficulty: Hard
leetcode: https://leetcode.com/problems/burst-balloons/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, interval-dp]
subsection: "Dynamic Programming - Interval and Matrix Chain DP"
---

# LeetCode 312 — Burst Balloons

**LeetCode:** [Burst Balloons](https://leetcode.com/problems/burst-balloons/)

## Problem

You are given `n` balloons arranged in a row, each labeled with an integer value in `nums`. Bursting balloon `i` awards `nums[i - 1] * nums[i] * nums[i + 1]` coins, where out-of-bounds indices on either end act as virtual balloons with value `1`. Once a balloon bursts, its former left and right neighbors become adjacent. Determine the maximum total coins obtainable by bursting every balloon in an optimal order.

**Example:**
```text
Input:  nums = {3, 1, 5, 8}
Output: 167
Explanation: Burst in order 1 -> 5 -> 3 -> 8:
             (3*1*5) + (3*5*8) + (1*3*8) + (1*8*1) = 15 + 120 + 24 + 8 = 167.
```

---

## Optimal Approach: Reverse-Order "Last Balloon Burst" Interval DP ($O(n^3)$)

### 1. Core Intuition

Choosing which balloon bursts **first** dynamically alters neighbor adjacencies across subproblems, breaking subproblem independence. Instead, pad `nums` with `1` at both ends (`val` of length `m = n + 2`) and decide which balloon `k` (`l < k < r`) bursts **last** inside the open interval `(l, r)`:
- When `k` is the final remaining balloon strictly between boundaries `l` and `r`, all balloons inside `(l, k)` and `(k, r)` have already vanished—so `k`'s immediate neighbors at the moment it bursts are guaranteed to be `val[l]` and `val[r]`!
- This decouples `(l, k)` and `(k, r)` into completely independent subproblems:
  $$\text{dp}[l][r] = \max_{l < k < r} \Big(\text{dp}[l][k] + \text{dp}[k][r] + \text{val}[l] \cdot \text{val}[k] \cdot \text{val}[r]\Big)$$

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int maxCoins(vector<int>& nums) {
        int n = static_cast<int>(nums.size());
        vector<int> val(n + 2, 1);
        for (int i = 0; i < n; ++i) {
            val[i + 1] = nums[i];
        }

        int m = n + 2;
        vector<vector<int>> dp(m, vector<int>(m, 0));

        // len = r - l is the distance between open boundary indices l and r
        for (int len = 2; len < m; ++len) {
            for (int l = 0; l + len < m; ++l) {
                int r = l + len;
                for (int k = l + 1; k < r; ++k) {
                    int coins = dp[l][k] + dp[k][r] + val[l] * val[k] * val[r];
                    dp[l][r] = max(dp[l][r], coins);
                }
            }
        }

        return dp[0][m - 1];
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {3, 1, 5, 8}` $\rightarrow$ `val = {1, 3, 1, 5, 8, 1}` (`m = 6`)

- `len = 2` (single interior balloon):
  - `dp[0][2] = 1*3*1 = 3`, `dp[1][3] = 3*1*5 = 15`, `dp[2][4] = 1*5*8 = 40`, `dp[3][5] = 5*8*1 = 40`.
- `len = 3`:
  - `dp[0][3] = max(dp[1][3] + 1*3*5, dp[0][2] + 1*1*5) = max(30, 8) = 30`.
  - `dp[1][4] = max(dp[2][4] + 3*1*8, dp[1][3] + 3*5*8) = max(64, 135) = 135`.
  - `dp[2][5] = max(dp[3][5] + 1*5*1, dp[2][4] + 1*8*1) = max(45, 48) = 48`.
- `len = 4`:
  - `dp[0][4] = max(dp[1][4] + 1*3*8, ...) = 135 + 24 = 159`.
  - `dp[1][5] = max(dp[1][4] + 3*8*1, ...) = 135 + 24 = 159`.
- `len = 5` (`l = 0, r = 5`):
  - `k = 4` (`val[4] = 8` burst last): `dp[0][4] + dp[4][5] + 1*8*1 = 159 + 0 + 8 = 167`.

**Final Output:** `167`

### 4. Why This Works

Fixing the **last** operation inside `(l, r)` freezes the outer boundary values `val[l]` and `val[r]`, restoring optimal substructure across disjoint left and right open intervals.

### 5. Important Edge Cases & Follow-Ups

- **Zero-valued balloons (`nums = {0, 5, 0}`):** Zero balloons can simply be burst first for `0` coins without modifying boundary products for remaining positive balloons.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n^3)$ | Iterates over $O(n^2)$ intervals `(l, r)`, evaluating $O(n)$ last-burst pivots `k` per interval. |
| **Space** | $O(n^2)$ | Stores the `(n + 2) x (n + 2)` interval table `dp`. |

> **Interview Pattern:** Reverse-Time Interval Split ("Which element is processed **last** in `(l, r)`?"). Use whenever removing an element merges its neighbors.
