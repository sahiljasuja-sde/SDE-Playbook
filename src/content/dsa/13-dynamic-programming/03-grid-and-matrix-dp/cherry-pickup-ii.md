---
title: Cherry Pickup II
order: 1025
difficulty: Hard
leetcode: https://leetcode.com/problems/cherry-pickup-ii/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, grid-dp]
subsection: "Dynamic Programming - Grid and Matrix DP"
---

# LeetCode 1463 — Cherry Pickup II

**LeetCode:** [Cherry Pickup II](https://leetcode.com/problems/cherry-pickup-ii/)

## Problem

You are given a `rows x cols` matrix `grid` representing a field of cherries where `grid[i][j]` represents the number of cherries you can collect from the `(i, j)` cell. You have two robots that can collect cherries for you:
- **Robot #1** is located at the **top-left corner** `(0, 0)`, and
- **Robot #2** is located at the **top-right corner** `(0, cols - 1)`.

From `(r, c)`, a robot can move to `(r + 1, c - 1)`, `(r + 1, c)`, or `(r + 1, c + 1)`. When both robots pass through the same cell, only one takes the cherries. Return *the maximum number of cherries collection using both robots*.

**Example:**
```text
Input:  grid = {{3, 1, 1}, {2, 5, 1}, {1, 5, 5}, {2, 1, 1}}
Output: 24
Explanation: Robot 1 takes (0,0)->(1,0)->(2,1)->(3,0) (3+2+5+2=12) and Robot 2 takes (0,2)->(1,1)->(2,2)->(3,1) (1+5+5+1=12) -> 24.
```

---

## Optimal Approach: Row-Synchronized 2-Robot Rolling 2D DP ($O(C^2)$ Space)

### 1. Core Intuition

Both robots advance downward **one row per step**, so at row `r` their positions are completely specified by their two column indices `(c1, c2)`:
- Maintain `vector<vector<int>> dp(cols, vector<int>(cols, -1))` representing the maximum cherries collected up to row `r - 1` with Robot 1 at `c1` and Robot 2 at `c2`.
- Seed row `0`: `dp[0][cols - 1] = grid[0][0] + (cols > 1 ? grid[0][cols - 1] : 0)`.
- For each row `r = 1 .. rows - 1`, iterate over every reachable pair `(c1, c2)` and all $3 \times 3 = 9$ next-column combinations `(nc1, nc2)` (`nc1 = c1 + d1`, `nc2 = c2 + d2` for `d1, d2 in {-1, 0, +1}`):
  $$\text{nextDp}[\text{nc}_1][\text{nc}_2] = \max\Big(\text{nextDp}[\text{nc}_1][\text{nc}_2],\; \text{dp}[c_1][c_2] + \text{grid}[r][\text{nc}_1] + (\text{nc}_1 == \text{nc}_2 \mathbin{?} 0 : \text{grid}[r][\text{nc}_2])\Big)$$

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int cherryPickup(vector<vector<int>>& grid) {
        int rows = static_cast<int>(grid.size());
        int cols = static_cast<int>(grid[0].size());

        vector<vector<int>> dp(cols, vector<int>(cols, -1));
        dp[0][cols - 1] = grid[0][0] + (cols > 1 ? grid[0][cols - 1] : 0);

        for (int r = 1; r < rows; ++r) {
            vector<vector<int>> nextDp(cols, vector<int>(cols, -1));

            for (int c1 = 0; c1 < cols; ++c1) {
                for (int c2 = 0; c2 < cols; ++c2) {
                    if (dp[c1][c2] < 0) {
                        continue;
                    }

                    for (int d1 = -1; d1 <= 1; ++d1) {
                        int nc1 = c1 + d1;
                        if (nc1 < 0 || nc1 >= cols) {
                            continue;
                        }

                        for (int d2 = -1; d2 <= 1; ++d2) {
                            int nc2 = c2 + d2;
                            if (nc2 < 0 || nc2 >= cols) {
                                continue;
                            }

                            int gain = grid[r][nc1] + (nc1 == nc2 ? 0 : grid[r][nc2]);
                            nextDp[nc1][nc2] = max(nextDp[nc1][nc2], dp[c1][c2] + gain);
                        }
                    }
                }
            }

            dp = move(nextDp);
        }

        int maxCherries = 0;
        for (int c1 = 0; c1 < cols; ++c1) {
            for (int c2 = 0; c2 < cols; ++c2) {
                maxCherries = max(maxCherries, dp[c1][c2]);
            }
        }

        return maxCherries;
    }
};
```

### 3. Detailed Dry Run

**Input:** `grid = {{3, 1, 1}, {2, 5, 1}, {1, 5, 5}, {2, 1, 1}}` (`4 x 3`)

- `r = 0`: `dp[0][2] = 3 + 1 = 4`.
- `r = 1`: from `(0, 2)`, `(nc1 = 0, nc2 = 1)` gives `4 + 2 + 5 = 11` (`nextDp[0][1] = 11`).
- `r = 2`: from `(0, 1)`, `(nc1 = 1, nc2 = 2)` gives `11 + 5 + 5 = 21` (`nextDp[1][2] = 21`).
- `r = 3`: from `(1, 2)`, `(nc1 = 0, nc2 = 1)` gives `21 + 2 + 1 = 24` (`nextDp[0][1] = 24`).
- Max across final `dp` = `24`.

**Final Output:** `24`

### 4. Why This Works

Because both robots share row index `r` at every step, `r` serves as the outer stage index, compressing the 3D state `(r, c1, c2)` into two $C \times C$ matrices while checking `dp[c1][c2] >= 0` prunes unreachable column pairs in early rows.

### 5. Important Edge Cases & Follow-Ups

- **Single column (`cols == 1`):** `cols > 1 ? ... : 0` avoids double-counting `grid[0][0]` at initialization.
- **Symmetry pruning:** Because the two robots are interchangeable, restricting `c1 <= c2` cuts the state space in half.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(R \cdot C^2)$ | Iterates over $R$ rows, $C^2$ column pairs, and $9$ constant move combinations per pair. |
| **Space** | $O(C^2)$ | Compresses the $R \times C \times C$ DP table to two $C \times C$ rolling matrices. |

> **Interview Pattern:** Multi-Agent Row-Synchronized DP (`dp[c1][c2]` with 9-way `(d1, d2)` transition and `nc1 == nc2` deduplication).
