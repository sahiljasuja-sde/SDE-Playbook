---
title: Unique Paths II
order: 116
subsection: "Dynamic Programming"
difficulty: Medium
leetcode: https://leetcode.com/problems/unique-paths-ii/
tags: [dsa, cpp, faang-160, dynamic-programming, matrix]
---

# LeetCode 63 — Unique Paths II

**LeetCode:** [Unique Paths II](https://leetcode.com/problems/unique-paths-ii/)

## Problem

You are given an `m x n` integer array `obstacleGrid`. There is a robot initially located at `(0, 0)` trying to reach `(m - 1, n - 1)` by moving only **down** or **right**. An obstacle and space are marked as `1` or `0` respectively in `obstacleGrid`. Return the **number of possible unique paths** that the robot can take to reach the bottom-right corner.

**Example:**
```text
Input:  obstacleGrid = {{0, 0, 0},
                        {0, 1, 0},
                        {0, 0, 0}}
Output: 2
Explanation: The center obstacle at (1, 1) zeroes dp[1] = 0, leaving 2 valid perimeter paths.
```

---

## Optimal Approach: Obstacle-Reset Rolling 1D Dynamic Programming ($O(N)$ Space)

### 1. Core Intuition

Unlike Unique Paths I, combinatorics no longer applies once arbitrary obstacles block cells—making **1D rolling DP** the optimal approach:
1. If `obstacleGrid[0][0] == 1` or `obstacleGrid[rows - 1][cols - 1] == 1`, return `0` immediately.
2. Initialize `vector<long long> dp(cols, 0)` with `dp[0] = 1` (using `long long` avoids intermediate overflow on blocked dead-end paths).
3. For each row `r` from `0` to `rows - 1`:
   - For each column `c` from `0` to `cols - 1`:
     - If `obstacleGrid[r][c] == 1`, set `dp[c] = 0` (blocked cells transmit zero paths).
     - Else if `c > 0`, add left-neighbor paths: `dp[c] += dp[c - 1]`.
4. Return `static_cast<int>(dp[cols - 1])`.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int uniquePathsWithObstacles(vector<vector<int>>& obstacleGrid) {
        int rows = static_cast<int>(obstacleGrid.size());
        int cols = static_cast<int>(obstacleGrid[0].size());

        if (obstacleGrid[0][0] == 1 || obstacleGrid[rows - 1][cols - 1] == 1) {
            return 0;
        }

        vector<long long> dp(cols, 0);
        dp[0] = 1;

        for (int r = 0; r < rows; ++r) {
            for (int c = 0; c < cols; ++c) {
                if (obstacleGrid[r][c] == 1) {
                    dp[c] = 0;
                } else if (c > 0) {
                    dp[c] += dp[c - 1];
                }
            }
        }

        return static_cast<int>(dp[cols - 1]);
    }
};
```

### 3. Detailed Dry Run

**Input:** `obstacleGrid = {{0, 0, 0}, {0, 1, 0}, {0, 0, 0}}`

- Init: `dp = {1, 0, 0}`.
- Row 0: `dp = {1, 1, 1}`.
- Row 1: `c = 0 -> 1`, `c = 1` (obstacle) `-> 0`, `c = 2 -> 1 + 0 = 1` $\rightarrow$ `dp = {1, 0, 1}`.
- Row 2: `c = 0 -> 1`, `c = 1 -> 0 + 1 = 1`, `c = 2 -> 1 + 1 = 2` $\rightarrow$ `dp = {1, 1, 2}`.
- Returns `2`.

**Final Output:** `2`

### 4. Why This Works

Evaluating column `c = 0` inside the inner loop ensures that once an obstacle appears anywhere in the first column (`obstacleGrid[r][0] == 1`), `dp[0]` resets to `0` and stays `0` for all subsequent rows below it.

### 5. Important Edge Cases & Follow-Ups

- **Obstacle at start `(0, 0)` or finish `(m - 1, n - 1)`:** Caught immediately at the top of the function.
- **Obstacle in row `0` or column `0`:** Properly zeroes `dp[c]` (and `dp[0]` for column `0`), blocking all downstream cells along that edge.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(M \cdot N)$ | Visits every grid cell once. |
| **Space** | $O(N)$ | Uses a single 1D row buffer of length `cols`. |

> **Interview Pattern:** Rolling 1D Grid DP with Obstacle Zeroing (`if (grid[r][c] == 1) dp[c] = 0;`). Using `long long` prevents signed integer overflow on unreachable high-path pockets.
