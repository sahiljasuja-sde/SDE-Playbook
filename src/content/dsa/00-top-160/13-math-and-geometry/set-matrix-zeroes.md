---
title: Set Matrix Zeroes
order: 145
subsection: "Math & Geometry"
difficulty: Medium
leetcode: https://leetcode.com/problems/set-matrix-zeroes/
tags: [dsa, cpp, faang-160, math, matrix, hash-table]
---

# LeetCode 73 — Set Matrix Zeroes

**LeetCode:** [Set Matrix Zeroes](https://leetcode.com/problems/set-matrix-zeroes/)

## Problem

Given an `m x n` integer matrix `matrix`, if an element is `0`, set its entire row and column to `0`'s. You must do it **in-place**.

**Example:**
```text
Input:  matrix = {{1, 1, 1},
                  {1, 0, 1},
                  {1, 1, 1}}
Output: {{1, 0, 1},
         {0, 0, 0},
         {1, 0, 1}}
Explanation: Use row 0 and column 0 as in-place zero indicators plus one boolean flag for column 0.
```

---

## Optimal Approach: In-Place First-Row/Column Marker Flags ($O(1)$ Space)

### 1. Core Intuition

Instead of allocating $O(M + N)$ marker arrays, repurpose **row `0`** and **column `0`** of `matrix` itself to store whether each column `c >= 1` or row `r >= 0` must be zeroed. Because `matrix[0][0]` sits at the intersection of row `0` and column `0`, use `matrix[0][0]` for **row `0`** and a dedicated `bool firstColZero = false` for **column `0`**:
1. **Mark pass (`r = 0 .. rows - 1`):**
   - If `matrix[r][0] == 0`, set `firstColZero = true`.
   - For `c = 1 .. cols - 1`: if `matrix[r][c] == 0`, set `matrix[r][0] = 0` and `matrix[0][c] = 0`.
2. **Bottom-up zeroing pass (`r = rows - 1` down to `0`):**
   - Iterate rows **bottom-to-top** so row `0`'s column flags are read *before* row `0` itself gets overwritten!
   - For `c = cols - 1` down to `1`: if `matrix[r][0] == 0 || matrix[0][c] == 0`, set `matrix[r][c] = 0`.
   - If `firstColZero`, set `matrix[r][0] = 0`.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    void setZeroes(vector<vector<int>>& matrix) {
        int rows = static_cast<int>(matrix.size());
        int cols = static_cast<int>(matrix[0].size());
        bool firstColZero = false;

        // Pass 1: Record row and column zero markers in row 0 & col 0
        for (int r = 0; r < rows; ++r) {
            if (matrix[r][0] == 0) {
                firstColZero = true;
            }
            for (int c = 1; c < cols; ++c) {
                if (matrix[r][c] == 0) {
                    matrix[r][0] = 0;
                    matrix[0][c] = 0;
                }
            }
        }

        // Pass 2: Apply zero markers bottom-up so row 0 markers stay intact until last
        for (int r = rows - 1; r >= 0; --r) {
            for (int c = cols - 1; c >= 1; --c) {
                if (matrix[r][0] == 0 || matrix[0][c] == 0) {
                    matrix[r][c] = 0;
                }
            }
            if (firstColZero) {
                matrix[r][0] = 0;
            }
        }
    }
};
```

### 3. Detailed Dry Run

**Input:** `matrix = {{0, 1, 2, 0}, {3, 4, 5, 2}, {1, 3, 1, 5}}`

- **Pass 1:**
  - `r = 0`: `matrix[0][0] == 0` $\rightarrow$ `firstColZero = true`; `c = 3` (`0`) $\rightarrow$ `matrix[0][0] = 0, matrix[0][3] = 0`.
  - `r = 1, 2`: no zeroes.
- **Pass 2 (bottom-up):**
  - `r = 2`: `c = 3` (`matrix[0][3] == 0` $\rightarrow$ `0`); `firstColZero` $\rightarrow$ `matrix[2][0] = 0` $\rightarrow$ `{0, 3, 1, 0}`.
  - `r = 1`: `c = 3` $\rightarrow$ `0`; `firstColZero` $\rightarrow$ `matrix[1][0] = 0` $\rightarrow$ `{0, 4, 5, 0}`.
  - `r = 0`: `matrix[0][0] == 0` zeroes `c = 3, 2, 1`; `firstColZero` zeroes `matrix[0][0]` $\rightarrow$ `{0, 0, 0, 0}`.

**Final Output:** `{{0, 0, 0, 0}, {0, 4, 5, 0}, {0, 3, 1, 0}}`

### 4. Why This Works

Separating `firstColZero` from `matrix[0][0]` eliminates the corner collision, while sweeping Pass 2 bottom-to-top preserves the column header flags in row `0` until every interior row `1 .. rows - 1` has been processed.

### 5. Important Edge Cases & Follow-Ups

- **Zero only in row `0` (`{{1, 0, 1}, {1, 1, 1}}`):** `firstColZero` stays `false`, `matrix[0][0]` becomes `0` (zeroing row `0`), while column `0` remains `1` on row `1`.
- **Zero only in column `0` (`{{1, 1}, {0, 1}}`):** `firstColZero` becomes `true` (zeroing column `0`), while `matrix[0][0]` stays `1` so row `0`'s other entries remain `1`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(M \cdot N)$ | Two full matrix passes over $M \cdot N$ entries. |
| **Space** | $O(1)$ | Uses only a single boolean variable `firstColZero` plus in-place header cells. |

> **Interview Pattern:** In-Place Header-Row/Col Projection + Bottom-Up Cleanup (`firstColZero` disambiguates `matrix[0][0]`).
