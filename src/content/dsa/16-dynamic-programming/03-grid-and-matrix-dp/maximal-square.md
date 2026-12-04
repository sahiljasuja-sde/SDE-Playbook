---
title: Maximal Square
order: 1022
difficulty: Medium
leetcode: https://leetcode.com/problems/maximal-square/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, grid-dp, matrix]
subsection: "Dynamic Programming - Grid and Matrix DP"
---

# LeetCode 221 — Maximal Square

**LeetCode:** [Maximal Square](https://leetcode.com/problems/maximal-square/)

## Problem

Given an `m x n` binary `matrix` filled with `'0'`'s and `'1'`'s, *find the largest square containing only `'1'`'s and return its area*.

**Example:**
```text
Input:  matrix = {{'1','0','1','0','0'},
                  {'1','0','1','1','1'},
                  {'1','1','1','1','1'},
                  {'1','0','0','1','0'}}
Output: 4
Explanation: Largest all-'1' square has side length 2 -> area = 2 * 2 = 4.
```

---

## Optimal Approach: 3-Neighbor Square-Side Extension DP ($O(n)$ Space)

### 1. Core Intuition

Let `dp[r][c]` be the **side length** of the largest all-`'1'` square whose **bottom-right corner** sits at `(r, c)`. A square of side `k` ending at `(r, c)` exists if and only if `matrix[r][c] == '1'` AND squares of side at least `k - 1` end at its **top** `(r - 1, c)`, **left** `(r, c - 1)`, and **top-left** `(r - 1, c - 1)` neighbors:
$$\text{dp}[r][c] = \begin{cases} 1 + \min\big(\text{dp}[r - 1][c],\; \text{dp}[r][c - 1],\; \text{dp}[r - 1][c - 1]\big) & \text{if } \text{matrix}[r][c] == \text{'1'} \\ 0 & \text{if } \text{matrix}[r][c] == \text{'0'} \end{cases}$$
Compress to a 1D array `vector<int> dp(cols + 1, 0)` by saving `prevDiag` (`dp[r - 1][c - 1]`) before overwriting `dp[c]`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int maximalSquare(vector<vector<char>>& matrix) {
        int rows = static_cast<int>(matrix.size());
        int cols = static_cast<int>(matrix[0].size());

        vector<int> dp(cols + 1, 0);
        int maxSide = 0;

        for (int r = 0; r < rows; ++r) {
            int prevDiag = 0;
            for (int c = 1; c <= cols; ++c) {
                int savedTop = dp[c];
                if (matrix[r][c - 1] == '1') {
                    dp[c] = 1 + min({dp[c], dp[c - 1], prevDiag});
                    maxSide = max(maxSide, dp[c]);
                } else {
                    dp[c] = 0;
                }
                prevDiag = savedTop;
            }
        }

        return maxSide * maxSide;
    }
};
```

### 3. Detailed Dry Run

**Input:** `matrix = {{'1','0','1','0','0'}, {'1','0','1','1','1'}, {'1','1','1','1','1'}, {'1','0','0','1','0'}}`

- `r = 0`: `dp = {0, 1, 0, 1, 0, 0}`, `maxSide = 1`.
- `r = 1`: `dp = {0, 1, 0, 1, 1, 1}`, `maxSide = 1`.
- `r = 2`:
  - `c = 1..3`: `dp[1..3] = {1, 1, 1}`.
  - `c = 4`: `1 + min({1, 1, 1}) = 2` (`maxSide = 2`).
  - `c = 5`: `1 + min({1, 2, 1}) = 2` (`dp = {0, 1, 1, 1, 2, 2}`).
- `r = 3`: `dp = {0, 1, 0, 0, 1, 0}`, `maxSide = 2`.
- Area = `maxSide * maxSide = 2 * 2 = 4`.

**Final Output:** `4`

### 4. Why This Works

Any square of side `s` ending at `(r, c)` decomposes into `(r, c)` plus three overlapping squares of side `s - 1` ending at `(r - 1, c)`, `(r, c - 1)`, and `(r - 1, c - 1)`, so the bottleneck among those three neighbors strictly bounds the maximum side length at `(r, c)`.

### 5. Important Edge Cases & Follow-Ups

- **All `'0'`s (`matrix = {{'0'}}`):** `maxSide` stays `0`, returning `0`.
- **Follow-up — Maximal Rectangle (LC 85):** Rectangles have independent width and height, so `min(top, left, diag)` no longer applies—build row-by-row column heights and run Largest Rectangle in Histogram (Monotonic Stack) in $O(m \cdot n)$ time.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(m \cdot n)$ | Evaluates every matrix cell in $O(1)$ time. |
| **Space** | $O(n)$ | Uses a padded 1D array of length `cols + 1` plus scalar `prevDiag`. |

> **Interview Pattern:** Bottom-Right Square Expansion (`1 + min({top, left, topLeft})`) with `savedTop -> prevDiag` 1D space compression.
