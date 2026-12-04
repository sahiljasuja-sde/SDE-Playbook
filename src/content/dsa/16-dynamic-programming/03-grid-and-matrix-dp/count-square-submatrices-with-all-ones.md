---
title: Count Square Submatrices with All Ones
order: 1026
difficulty: Medium
leetcode: https://leetcode.com/problems/count-square-submatrices-with-all-ones/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, grid-dp, matrix]
subsection: "Dynamic Programming - Grid and Matrix DP"
---

# LeetCode 1277 — Count Square Submatrices with All Ones

**LeetCode:** [Count Square Submatrices with All Ones](https://leetcode.com/problems/count-square-submatrices-with-all-ones/)

## Problem

Given a `m * n` matrix of ones and zeros, return how many **square** submatrices have all ones.

**Example:**
```text
Input:  matrix = {{0, 1, 1, 1},
                  {1, 1, 1, 1},
                  {0, 1, 1, 1}}
Output: 15
Explanation: 10 squares of side 1 + 4 squares of side 2 + 1 square of side 3 = 15.
```

---

## Optimal Approach: Maximal-Square Side-Length Summation DP ($O(n)$ Space)

### 1. Core Intuition

If the largest all-`1` square whose **bottom-right corner** is `(r, c)` has side length `k = dp[r][c]`, then `(r, c)` is simultaneously the bottom-right corner of **exact `k` valid squares**—one of side `1`, one of side `2`, ..., and one of side `k`! Therefore, the total number of all-`1` square submatrices in the entire grid equals the sum of all Maximal Square (LC 221) DP entries:
$$\text{totalSquares} = \sum_{r=0}^{m-1} \sum_{c=0}^{n-1} \text{dp}[r][c]$$

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int countSquares(vector<vector<int>>& matrix) {
        int rows = static_cast<int>(matrix.size());
        int cols = static_cast<int>(matrix[0].size());

        vector<int> dp(cols + 1, 0);
        int totalSquares = 0;

        for (int r = 0; r < rows; ++r) {
            int prevDiag = 0;
            for (int c = 1; c <= cols; ++c) {
                int savedTop = dp[c];
                if (matrix[r][c - 1] == 1) {
                    dp[c] = 1 + min({dp[c], dp[c - 1], prevDiag});
                    totalSquares += dp[c];
                } else {
                    dp[c] = 0;
                }
                prevDiag = savedTop;
            }
        }

        return totalSquares;
    }
};
```

### 3. Detailed Dry Run

**Input:** `matrix = {{0, 1, 1, 1}, {1, 1, 1, 1}, {0, 1, 1, 1}}`

- `r = 0`: `dp = {0, 0, 1, 1, 1}` $\rightarrow$ row sum = `3` (`totalSquares = 3`).
- `r = 1`: `dp = {0, 1, 1, 2, 2}` $\rightarrow$ row sum = `6` (`totalSquares = 9`).
- `r = 2`: `dp = {0, 0, 1, 2, 3}` $\rightarrow$ row sum = `6` (`totalSquares = 15`).

**Final Output:** `15`

### 4. Why This Works

Every square submatrix in the grid has a unique bottom-right corner `(r, c)` and a unique side length `s in [1, dp[r][c]]`, establishing an exact bijection between all-`1` squares and `sum(dp[r][c])`.

### 5. Important Edge Cases & Follow-Ups

- **All `0`s (`matrix = {{0, 0}, {0, 0}}`):** `dp` remains all `0`s, returning `0`.
- **Follow-up — Count Submatrices With All Ones (LC 1504, arbitrary rectangles):** Build row-by-row column heights and use a monotonic increasing stack to sum rectangular submatrices ending at each `(r, c)` in $O(m \cdot n)$ time.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(m \cdot n)$ | Evaluates every matrix entry in $O(1)$ time. |
| **Space** | $O(n)$ | Single padded 1D array of size `cols + 1` plus scalar `prevDiag`. |

> **Interview Pattern:** Bijective DP Entry Summation (`dp[r][c] = k` $\implies$ `k` nested squares anchored at bottom-right `(r, c)`).
