---
title: Unique Paths II
order: 1018
difficulty: Medium
leetcode: https://leetcode.com/problems/unique-paths-ii/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, grid-dp]
subsection: "Dynamic Programming - Grid and Matrix DP"
---

# LeetCode 63 — Unique Paths II

**LeetCode:** [Unique Paths II](https://leetcode.com/problems/unique-paths-ii/)

## Problem

You are given an `m x n` integer array `grid`. There is a robot initially located at the **top-left corner** (`grid[0][0]`). The robot tries to move to the **bottom-right corner** (`grid[m - 1][n - 1]`). The robot can only move either down or right at any point in time. An obstacle and space are marked as `1` or `0` respectively in `grid`. Return *the number of possible unique paths that the robot can take to reach the bottom-right corner*.

**Example:**
```text
Input:  obstacleGrid = {{0, 0, 0}, {0, 1, 0}, {0, 0, 0}}
Output: 2
Explanation: The center obstacle at (1, 1) zeroes out paths through it, leaving top-right and bottom-left paths.
```

---

## Optimal Approach: Obstacle-Zeroing Rolling 1D Grid DP ($O(n)$ Space)

### 1. Core Intuition

Extend Unique Paths (LC 62) with one obstacle rule: any cell `(r, c)` with `obstacleGrid[r][c] == 1` contributes `0` paths (`dp[c] = 0`), blocking path propagation both downward and rightward:
- Seed `dp[0] = 1` (assuming `obstacleGrid[0][0] == 0`).
- For every row `r = 0 .. m - 1` and column `c = 0 .. n - 1`:
  - If `obstacleGrid[r][c] == 1`, reset `dp[c] = 0` (even in column `0`, because an obstacle in column `0` blocks all cells below it!).
  - Otherwise, if `c > 0`, accumulate `dp[c] += dp[c - 1]`.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int uniquePathsWithObstacles(vector<vector<int>>& obstacleGrid) {
        int m = static_cast<int>(obstacleGrid.size());
        int n = static_cast<int>(obstacleGrid[0].size());

        if (obstacleGrid[0][0] == 1 || obstacleGrid[m - 1][n - 1] == 1) {
            return 0;
        }

        vector<long long> dp(n, 0);
        dp[0] = 1;

        for (int r = 0; r < m; ++r) {
            for (int c = 0; c < n; ++c) {
                if (obstacleGrid[r][c] == 1) {
                    dp[c] = 0;
                } else if (c > 0) {
                    dp[c] += dp[c - 1];
                }
            }
        }

        return static_cast<int>(dp[n - 1]);
    }
};
```

### 3. Detailed Dry Run

**Input:** `obstacleGrid = {{0, 0, 0}, {0, 1, 0}, {0, 0, 0}}`

- Init: `dp = {1, 0, 0}`.
- `r = 0`: `c = 0 -> 1`, `c = 1 -> 1`, `c = 2 -> 1` (`dp = {1, 1, 1}`).
- `r = 1`: `c = 0 -> 1`, `c = 1` (obstacle) `-> 0`, `c = 2 -> 1 + 0 = 1` (`dp = {1, 0, 1}`).
- `r = 2`: `c = 0 -> 1`, `c = 1 -> 0 + 1 = 1`, `c = 2 -> 1 + 1 = 2` (`dp = {1, 1, 2}`).

**Final Output:** `2`

### 4. Why This Works

Evaluating `c = 0` inside the loop ensures that once an obstacle appears in column `0`, `dp[0]` flips permanently from `1` to `0`, preventing unreachable cells below it from inheriting paths.

### 5. Important Edge Cases & Follow-Ups

- **Start `(0, 0)` or destination `(m - 1, n - 1)` blocked:** Early check returns `0` immediately.
- **Intermediate overflow protection:** Certain test cases have unreachable dead-end subgrids whose intermediate path counts exceed `INT_MAX` before being blocked by downstream obstacles; `vector<long long>` avoids signed overflow UB cleanly.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(m \cdot n)$ | Visits each grid cell once. |
| **Space** | $O(n)$ | Single 1D rolling row of size `n`. |

> **Interview Pattern:** Masked Grid DP (`if (blocked) dp[c] = 0; else if (c > 0) dp[c] += dp[c - 1];`).
