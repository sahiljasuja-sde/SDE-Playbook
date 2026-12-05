---
title: Minimum Path Sum
order: 1019
difficulty: Medium
leetcode: https://leetcode.com/problems/minimum-path-sum/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, grid-dp]
subsection: "Dynamic Programming - Grid and Matrix DP"
---

# LeetCode 64 — Minimum Path Sum

**LeetCode:** [Minimum Path Sum](https://leetcode.com/problems/minimum-path-sum/)

## Problem

Given a `m x n` `grid` filled with non-negative numbers, find a path from top left to bottom right, which **minimizes the sum of all numbers along its path**. **Note:** You can only move either down or right at any point in time.

**Example:**
```text
Input:  grid = {{1, 3, 1}, {1, 5, 1}, {4, 2, 1}}
Output: 7
Explanation: Path 1 -> 3 -> 1 -> 1 -> 1 minimizes the total sum to 7.
```

---

## Optimal Approach: Single-Row Min-Accumulation Grid DP ($O(n)$ Space)

### 1. Core Intuition

The minimum path sum to reach `(r, c)` adds `grid[r][c]` to the cheaper of the two predecessor cells `(r - 1, c)` and `(r, c - 1)`:
$$\text{dp}[r][c] = \text{grid}[r][c] + \min(\text{dp}[r - 1][c],\; \text{dp}[r][c - 1])$$
Compress to a single 1D row `vector<int> dp(n, INT_MAX)` with `dp[0] = 0`:
- At the start of each row `r`, column `0` can only arrive from above: `dp[0] += grid[r][0]`.
- For `c = 1 .. n - 1`: `dp[c] = grid[r][c] + min(dp[c], dp[c - 1])`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

class Solution {
public:
    int minPathSum(vector<vector<int>>& grid) {
        int m = static_cast<int>(grid.size());
        int n = static_cast<int>(grid[0].size());

        vector<int> dp(n, INT_MAX);
        dp[0] = 0;

        for (int r = 0; r < m; ++r) {
            dp[0] += grid[r][0];
            for (int c = 1; c < n; ++c) {
                dp[c] = grid[r][c] + min(dp[c], dp[c - 1]);
            }
        }

        return dp[n - 1];
    }
};
```

### 3. Detailed Dry Run

**Input:** `grid = {{1, 3, 1}, {1, 5, 1}, {4, 2, 1}}`

- Init: `dp = {0, INF, INF}`.
- `r = 0`: `dp[0] = 1`, `dp[1] = 3 + min(INF, 1) = 4`, `dp[2] = 1 + min(INF, 4) = 5` (`dp = {1, 4, 5}`).
- `r = 1`: `dp[0] = 2`, `dp[1] = 5 + min(4, 2) = 7`, `dp[2] = 1 + min(5, 7) = 6` (`dp = {2, 7, 6}`).
- `r = 2`: `dp[0] = 6`, `dp[1] = 2 + min(7, 6) = 8`, `dp[2] = 1 + min(6, 8) = 7` (`dp = {6, 8, 7}`).

**Final Output:** `7`

### 4. Why This Works

Initializing `dp[1 .. n - 1] = INT_MAX` and `dp[0] = 0` makes row `0` automatically compute prefix sums (`min(INT_MAX, dp[c - 1]) = dp[c - 1]`) without needing a separate row-0 initialization loop.

### 5. Important Edge Cases & Follow-Ups

- **`1 x 1` grid (`{{5}}`):** `dp[0]` becomes `5`, inner loop skips, returns `5`.
- **Follow-up — Reconstruct the path:** Store a `parent[r][c]` direction bit (`UP` vs `LEFT`) and backtrack from `(m - 1, n - 1)` to `(0, 0)`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(m \cdot n)$ | Evaluates every grid cell once. |
| **Space** | $O(n)$ | Single 1D row buffer without mutating the input `grid`. |

> **Interview Pattern:** Sentinel-Seeded 1D Grid Minimization (`dp(n, INT_MAX); dp[0] = 0;`). Eliminates separate boundary loops for row 0 and column 0.
