---
title: Cherry Pickup
order: 1024
difficulty: Hard
leetcode: https://leetcode.com/problems/cherry-pickup/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, grid-dp]
subsection: "Dynamic Programming - Grid and Matrix DP"
---

# LeetCode 741 — Cherry Pickup

**LeetCode:** [Cherry Pickup](https://leetcode.com/problems/cherry-pickup/)

## Problem

You are given an `n x n` `grid` representing a field of cherries (`0` = empty, `1` = cherry, `-1` = thorn blocking passage). Return *the maximum number of cherries you can collect* by:
1. Starting at `(0, 0)` and reaching `(n - 1, n - 1)` moving **right** or **down**, then
2. Returning from `(n - 1, n - 1)` to `(0, 0)` moving **left** or **up**.

Each cherry picked turns the cell empty (`0`), so a cell visited on both legs is counted **at most once**. If no valid path exists, return `0`.

**Example:**
```text
Input:  grid = {{0, 1, -1}, {1, 0, -1}, {1, 1, 1}}
Output: 5
Explanation: Outbound (0,0)->(0,1)->(1,1)->(1,2)->(2,2) and return (2,2)->(2,1)->(2,0)->(1,0)->(0,0) collect all 5 cherries.
```

---

## Optimal Approach: Synchronized Dual-Walker Diagonal-Step DP ($O(n^2)$ Space)

### 1. Core Intuition

Running two separate greedy/DP passes fails because the outbound path alters the grid for the return path. Instead, reverse the return leg `(n - 1, n - 1) -> (0, 0)` into a second **forward** leg `(0, 0) -> (n - 1, n - 1)`, and advance **both walkers simultaneously** one Manhattan step `t` at a time (`0 <= t <= 2n - 2`):
- At step `t`, Walker 1 is at `(r1, c1)` with `c1 = t - r1`, and Walker 2 is at `(r2, c2)` with `c2 = t - r2`.
- This reduces 4D coordinates `(r1, c1, r2, c2)` to a **2D rolling state `dp[r1][r2]`** per step `t`!
- Because both walkers share step `t`, they collide if and only if `r1 == r2` (which forces `c1 == c2`). Thus, the cherries collected at step `t` equal:
  $$\text{gain}(r_1, r_2) = \begin{cases} \text{grid}[r_1][c_1] & \text{if } r_1 == r_2 \\ \text{grid}[r_1][c_1] + \text{grid}[r_2][c_2] & \text{if } r_1 \neq r_2 \end{cases}$$

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int cherryPickup(vector<vector<int>>& grid) {
        int n = static_cast<int>(grid.size());
        if (grid[0][0] == -1 || grid[n - 1][n - 1] == -1) {
            return 0;
        }

        const int NEG_INF = -1e9;
        vector<vector<int>> dp(n, vector<int>(n, NEG_INF));
        dp[0][0] = grid[0][0];

        int maxSteps = 2 * n - 2;
        for (int t = 1; t <= maxSteps; ++t) {
            vector<vector<int>> nextDp(n, vector<int>(n, NEG_INF));
            int rMin = max(0, t - (n - 1));
            int rMax = min(n - 1, t);

            for (int r1 = rMin; r1 <= rMax; ++r1) {
                int c1 = t - r1;
                if (grid[r1][c1] == -1) {
                    continue;
                }

                for (int r2 = rMin; r2 <= rMax; ++r2) {
                    int c2 = t - r2;
                    if (grid[r2][c2] == -1) {
                        continue;
                    }

                    int bestPrev = NEG_INF;
                    // 4 predecessor pairs: (right/down for walker 1) x (right/down for walker 2)
                    bestPrev = max(bestPrev, dp[r1][r2]);
                    if (r1 > 0) bestPrev = max(bestPrev, dp[r1 - 1][r2]);
                    if (r2 > 0) bestPrev = max(bestPrev, dp[r1][r2 - 1]);
                    if (r1 > 0 && r2 > 0) bestPrev = max(bestPrev, dp[r1 - 1][r2 - 1]);

                    if (bestPrev == NEG_INF) {
                        continue;
                    }

                    int cherries = grid[r1][c1] + (r1 == r2 ? 0 : grid[r2][c2]);
                    nextDp[r1][r2] = bestPrev + cherries;
                }
            }
            dp = move(nextDp);
        }

        return max(0, dp[n - 1][n - 1]);
    }
};
```

### 3. Detailed Dry Run

**Input:** `grid = {{0, 1, -1}, {1, 0, -1}, {1, 1, 1}}` (`n = 3`, `maxSteps = 4`)

- `t = 0`: `dp[0][0] = 0`.
- `t = 1`: valid rows `{0, 1}` (`(0,1)` and `(1,0)`, both have `1`):
  - `nextDp[0][0] = 1`, `nextDp[0][1] = 2`, `nextDp[1][0] = 2`, `nextDp[1][1] = 1`.
- `t = 2`: `(0,2)` is `-1`, `(1,1)` has `0`, `(2,0)` has `1`:
  - `nextDp[1][2] = dp[0][1] + 0 + 1 = 3`, `nextDp[2][1] = 3`, `nextDp[2][2] = 2 + 1 = 3`.
- `t = 3`: `(1,2)` has `-1`, `(2,1)` has `1`:
  - `nextDp[2][2] = max(dp[1][2], dp[2][1], dp[2][2]) + 1 = 3 + 1 = 4`.
- `t = 4`: `(2,2)` has `1`:
  - `nextDp[2][2] = dp[2][2] + 1 = 4 + 1 = 5`.

**Final Output:** `5`

### 4. Why This Works

Synchronizing both walkers by step count `t = r + c` guarantees that any shared cell `(r, c)` is visited by both walkers at the *exact same step* `t`, making deduplication (`r1 == r2`) trivial and exact.

### 5. Important Edge Cases & Follow-Ups

- **Completely blocked path (`grid = {{1, -1}, {-1, 1}}`):** `dp[n - 1][n - 1]` stays `NEG_INF`, and `max(0, dp[n - 1][n - 1])` returns `0`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n^3)$ | Iterates over $2n - 1$ Manhattan diagonals with $O(n^2)$ row pairs `(r1, r2)` per diagonal. |
| **Space** | $O(n^2)$ | Compresses the 3D `(t, r1, r2)` state into two $n \times n$ rolling matrices. |

> **Interview Pattern:** Round-Trip to Dual-Forward Walker Synchronization (`c1 = t - r1, c2 = t - r2`). Eliminates grid mutation state by counting shared cells once when `r1 == r2`.
