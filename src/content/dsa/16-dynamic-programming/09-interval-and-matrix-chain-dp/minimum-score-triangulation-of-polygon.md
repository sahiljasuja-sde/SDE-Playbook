---
title: Minimum Score Triangulation of Polygon
order: 1077
difficulty: Medium
leetcode: https://leetcode.com/problems/minimum-score-triangulation-of-polygon/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, interval-dp, geometry]
subsection: "Dynamic Programming - Interval and Matrix Chain DP"
---

# LeetCode 1039 — Minimum Score Triangulation of Polygon

**LeetCode:** [Minimum Score Triangulation of Polygon](https://leetcode.com/problems/minimum-score-triangulation-of-polygon/)

## Problem

Given a convex `n`-sided polygon whose vertices carry positive integer weights in clockwise order (`values`), partition the polygon into `n - 2` triangles by drawing non-intersecting diagonals between vertices. Each triangle's score equals the product of its three corner weights. Return the smallest possible sum of triangle scores across all valid triangulations.

**Example:**
```text
Input:  values = {3, 7, 4, 5}
Output: 144
Explanation: Drawing diagonal (3, 4) creates triangles (3, 7, 4) and (3, 4, 5)
             with total score 3*7*4 + 3*4*5 = 84 + 60 = 144.
```

---

## Optimal Approach: Fixed-Base Apex-Split Interval DP ($O(n^3)$)

### 1. Core Intuition

Consider the sub-polygon formed by consecutive vertices `i, i + 1, ..., j` (`j - i >= 2`) closed by base edge `(i, j)`. In **every** valid triangulation of this sub-polygon, base edge `(i, j)` must belong to exactly one triangle `(i, k, j)` for some apex vertex `k` (`i < k < j`):
- Drawing chords `(i, k)` and `(k, j)` partitions the remaining vertices cleanly into two disjoint sub-polygons `i .. k` and `k .. j` (which degenerate to zero-area line segments with score `0` when adjacent):
  $$\text{dp}[i][j] = \min_{i < k < j} \Big(\text{dp}[i][k] + \text{dp}[k][j] + \text{values}[i] \cdot \text{values}[k] \cdot \text{values}[j]\Big)$$

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

class Solution {
public:
    int minScoreTriangulation(vector<int>& values) {
        int n = static_cast<int>(values.size());
        vector<vector<int>> dp(n, vector<int>(n, 0));

        for (int len = 2; len < n; ++len) {
            for (int i = 0; i + len < n; ++i) {
                int j = i + len;
                int best = INT_MAX;
                for (int k = i + 1; k < j; ++k) {
                    int score = dp[i][k] + dp[k][j] + values[i] * values[k] * values[j];
                    best = min(best, score);
                }
                dp[i][j] = best;
            }
        }

        return dp[0][n - 1];
    }
};
```

### 3. Detailed Dry Run

**Input:** `values = {3, 7, 4, 5}` (`n = 4`)

- `len = 2`:
  - `dp[0][2]` (`k = 1`): `3 * 7 * 4 = 84`.
  - `dp[1][3]` (`k = 2`): `7 * 4 * 5 = 140`.
- `len = 3` (`i = 0, j = 3`):
  - `k = 1`: `dp[0][1] (0) + dp[1][3] (140) + 3 * 7 * 5 (105) = 245`.
  - `k = 2`: `dp[0][2] (84) + dp[2][3] (0) + 3 * 4 * 5 (60) = 144`.
- `dp[0][3] = min(245, 144) = 144`.

**Final Output:** `144`

### 4. Why This Works

Isomorphic to Matrix Chain Multiplication: choosing apex `k` for base edge `(i, j)` uniquely decomposes any convex polygon triangulation into a binary tree of triangles with zero overlap.

### 5. Important Edge Cases & Follow-Ups

- **Triangle (`n == 3`, e.g., `values = {1, 2, 3}`):** Single iteration `len = 2, i = 0, j = 2, k = 1` returns `1 * 2 * 3 = 6`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n^3)$ | Evaluates $O(n)$ apex splits for each of the $\binom{n}{2}$ vertex intervals. |
| **Space** | $O(n^2)$ | Stores the `n x n` interval table `dp`. |

> **Interview Pattern:** Polygon-Base Apex Decomposition (`dp[i][j] = min_{i < k < j} (dp[i][k] + dp[k][j] + w[i]*w[k]*w[j])`).
