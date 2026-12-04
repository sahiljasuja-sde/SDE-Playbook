---
title: Minimum Falling Path Sum
order: 1021
difficulty: Medium
leetcode: https://leetcode.com/problems/minimum-falling-path-sum/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, grid-dp]
subsection: "Dynamic Programming - Grid and Matrix DP"
---

# LeetCode 931 — Minimum Falling Path Sum

**LeetCode:** [Minimum Falling Path Sum](https://leetcode.com/problems/minimum-falling-path-sum/)

## Problem

Given an `n x n` array of integers `matrix`, return *the **minimum sum** of any **falling path** through `matrix`*. A falling path starts at any element in the first row and chooses the element in the next row that is either directly below or diagonally left/right (`(r, c)` moves to `(r + 1, c - 1)`, `(r + 1, c)`, or `(r + 1, c + 1)`).

**Example:**
```text
Input:  matrix = {{2, 1, 3}, {6, 5, 4}, {7, 8, 9}}
Output: 13
Explanation: Falling path 1 -> 5 -> 7 (or 1 -> 4 -> 8) achieves minimum sum 13.
```

---

## Optimal Approach: Two-Row Sliding Neighborhood Grid DP ($O(n)$ Space)

### 1. Core Intuition

Unlike Minimum Path Sum (LC 64), cell `(r, c)` depends on **three** cells in row `r - 1`: `(r - 1, c - 1)`, `(r - 1, c)`, and `(r - 1, c + 1)`. Because `dp[c - 1]` would overwrite a value needed by `dp[c]` if mutated in-place, compute each row into a fresh `nextDp(n)` buffer and swap:
$$\text{nextDp}[c] = \text{matrix}[r][c] + \min\big(\text{dp}[c - 1],\; \text{dp}[c],\; \text{dp}[c + 1]\big)$$

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int minFallingPathSum(vector<vector<int>>& matrix) {
        int n = static_cast<int>(matrix.size());
        vector<int> dp = matrix[0];

        for (int r = 1; r < n; ++r) {
            vector<int> nextDp(n);
            for (int c = 0; c < n; ++c) {
                int bestAbove = dp[c];
                if (c > 0) {
                    bestAbove = min(bestAbove, dp[c - 1]);
                }
                if (c + 1 < n) {
                    bestAbove = min(bestAbove, dp[c + 1]);
                }
                nextDp[c] = matrix[r][c] + bestAbove;
            }
            dp = move(nextDp);
        }

        return *min_element(dp.begin(), dp.end());
    }
};
```

### 3. Detailed Dry Run

**Input:** `matrix = {{2, 1, 3}, {6, 5, 4}, {7, 8, 9}}`

- Init (`r = 0`): `dp = {2, 1, 3}`.
- `r = 1`:
  - `c = 0`: `6 + min(2, 1) = 7`
  - `c = 1`: `5 + min({2, 1, 3}) = 6`
  - `c = 2`: `4 + min(1, 3) = 5` (`dp = {7, 6, 5}`).
- `r = 2`:
  - `c = 0`: `7 + min(7, 6) = 13`
  - `c = 1`: `8 + min({7, 6, 5}) = 13`
  - `c = 2`: `9 + min(6, 5) = 14` (`dp = {13, 13, 14}`).
- `*min_element(dp)` = `13`.

**Final Output:** `13`

### 4. Why This Works

Separating `dp` (read-only previous row) from `nextDp` (write-only current row) prevents read-after-write hazards across the 3-neighbor stencil while keeping memory linear in `n`.

### 5. Important Edge Cases & Follow-Ups

- **`1 x 1` matrix (`{{-48}}`):** Loop runs `0` times and returns `-48`.
- **Follow-up — Minimum Falling Path Sum II (LC 1289, any column `c' != c` allowed):** Track only the **smallest** (`min1`, `minCol1`) and **second-smallest** (`min2`) values of the previous row to transition in $O(n^2)$ instead of $O(n^3)$.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n^2)$ | Evaluates all $n^2$ cells with up to 3 neighbor comparisons each. |
| **Space** | $O(n)$ | Maintains two 1D row vectors of length `n`. |

> **Interview Pattern:** Two-Row Stencil DP (`dp` vs `nextDp`). Always use a double buffer whenever `dp[r][c]` reads both `dp[r - 1][c - 1]` and `dp[r - 1][c + 1]`.
