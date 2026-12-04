---
title: Search a 2D Matrix
order: 26
subsection: "Binary Search"
difficulty: Medium
leetcode: https://leetcode.com/problems/search-a-2d-matrix/
tags: [dsa, cpp, faang-160, binary-search, matrix]
---

# LeetCode 74 — Search a 2D Matrix

**LeetCode:** [Search a 2D Matrix](https://leetcode.com/problems/search-a-2d-matrix/)

## Problem

You are given an $m \times n$ integer matrix where each row is sorted in non-decreasing order and the first integer of each row is greater than the last integer of the previous row. Given an integer `target`, return `true` if `target` is in `matrix` or `false` otherwise, in **$O(\log(m \cdot n))$ time**.

**Example:**
```text
Input:  matrix = {{1, 3, 5, 7}, {10, 11, 16, 20}, {23, 30, 34, 60}}, target = 3
Output: true
Explanation: Flattening row-major indices 0..(m*n - 1) maps index mid to matrix[mid / n][mid % n].
```

---

## Optimal Approach: Virtual 1D Flattened Index Binary Search

### 1. Core Intuition

Because the last element of row `r` is strictly less than the first element of row `r + 1`, reading `matrix` in row-major order forms a single sorted 1D sequence of length $m \cdot n$. Map any 1D index `mid` in `[0, m * n - 1]` directly to 2D coordinates in $O(1)$ without allocating a flattened array:
$$\text{row} = \lfloor \text{mid} / n \rfloor, \qquad \text{col} = \text{mid} \bmod n$$

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    bool searchMatrix(vector<vector<int>>& matrix, int target) {
        int m = static_cast<int>(matrix.size());
        int n = static_cast<int>(matrix[0].size());

        int l = 0;
        int r = m * n - 1;

        while (l <= r) {
            int mid = l + (r - l) / 2;
            int val = matrix[mid / n][mid % n];

            if (val == target) {
                return true;
            }
            if (val < target) {
                l = mid + 1;
            } else {
                r = mid - 1;
            }
        }

        return false;
    }
};
```

### 3. Detailed Dry Run

**Input:** `matrix = {{1, 3, 5, 7}, {10, 11, 16, 20}, {23, 30, 34, 60}}` (`m = 3, n = 4`), `target = 3`

- `l = 0, r = 11`: `mid = 5` $\rightarrow$ `(5 / 4, 5 % 4) = (1, 1)` $\rightarrow$ `val = 11 > 3` $\rightarrow$ `r = 4`.
- `l = 0, r = 4`: `mid = 2` $\rightarrow$ `(2 / 4, 2 % 4) = (0, 2)` $\rightarrow$ `val = 5 > 3` $\rightarrow$ `r = 1`.
- `l = 0, r = 1`: `mid = 0` $\rightarrow$ `(0 / 4, 0 % 4) = (0, 0)` $\rightarrow$ `val = 1 < 3` $\rightarrow$ `l = 1`.
- `l = 1, r = 1`: `mid = 1` $\rightarrow$ `(1 / 4, 1 % 4) = (0, 1)` $\rightarrow$ `val = 3 == 3` $\rightarrow$ returns `true`.

**Final Output:** `true`

### 4. Why This Works

Row-major division and modulo (`mid / n`, `mid % n`) preserve global sorted order across row boundaries while requiring zero extra memory.

### 5. Important Edge Cases & Follow-Ups

- **Single-row or single-column matrix:** `m * n - 1` works seamlessly for `1 x N` and `M x 1` grids.
- **Follow-up — Search a 2D Matrix II (LC 240, rows and columns sorted independently):** Start at the top-right corner `(0, n - 1)`: move left (`--c`) if `val > target`, or down (`++r`) if `val < target`, solving in $O(m + n)$ time.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(\log(m \cdot n))$ | Binary searches across $m \cdot n$ virtual elements. |
| **Space** | $O(1)$ | Maps 1D indices to `(r, c)` on the fly without copying the grid. |

> **Interview Pattern:** Row-Major Coordinate Projection (`row = mid / cols`, `col = mid % cols`). Always divide/mod by **column count `n`**, never row count `m`.
