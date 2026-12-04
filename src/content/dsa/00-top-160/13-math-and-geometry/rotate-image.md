---
title: Rotate Image
order: 143
subsection: "Math & Geometry"
difficulty: Medium
leetcode: https://leetcode.com/problems/rotate-image/
tags: [dsa, cpp, faang-160, math, matrix]
---

# LeetCode 48 — Rotate Image

**LeetCode:** [Rotate Image](https://leetcode.com/problems/rotate-image/)

## Problem

You are given an `n x n` 2D `matrix` representing an image, rotate the image by **90 degrees (clockwise)** **in-place**. You have to rotate the image in-place, which means you have to modify the input 2D matrix directly. **DO NOT** allocate another 2D matrix and do the rotation.

**Example:**
```text
Input:  matrix = {{1, 2, 3},
                  {4, 5, 6},
                  {7, 8, 9}}
Output: {{7, 4, 1},
         {8, 5, 2},
         {9, 6, 3}}
Explanation: Transposing across the main diagonal and reversing each row maps (r, c) -> (c, r) -> (c, n - 1 - r).
```

---

## Optimal Approach: Main-Diagonal Transpose + Horizontal Row Reverse ($O(1)$ Space)

### 1. Core Intuition

A $90^\circ$ clockwise rotation maps every coordinate `(r, c)` to `(c, n - 1 - r)`. Rather than juggling 4-way cyclic ring swaps, decompose that coordinate mapping into two elementary in-place linear-algebra operations:
1. **Transpose across the main diagonal:** Swap `matrix[r][c]` with `matrix[c][r]` for all upper-triangular entries (`0 <= r < n` and `r + 1 <= c < n`), mapping `(r, c) -> (c, r)`.
2. **Reverse each row horizontally:** Call `reverse(matrix[r].begin(), matrix[r].end())` on every row `r`, mapping `(c, r) -> (c, n - 1 - r)`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

class Solution {
public:
    void rotate(vector<vector<int>>& matrix) {
        int n = static_cast<int>(matrix.size());

        // Step 1: Transpose in-place across main diagonal
        for (int r = 0; r < n; ++r) {
            for (int c = r + 1; c < n; ++c) {
                swap(matrix[r][c], matrix[c][r]);
            }
        }

        // Step 2: Reverse each row horizontally
        for (int r = 0; r < n; ++r) {
            reverse(matrix[r].begin(), matrix[r].end());
        }
    }
};
```

### 3. Detailed Dry Run

**Input:** `matrix = {{1, 2, 3}, {4, 5, 6}, {7, 8, 9}}`

- **After Transpose:**
  - `swap(1, 3)` (`2 <-> 4`), `swap(2, 6)` (`3 <-> 7`), `swap(5, 7)` (`6 <-> 8`).
  - `matrix = {{1, 4, 7}, {2, 5, 8}, {3, 6, 9}}`.
- **After Row Reversals:**
  - Row 0: `{7, 4, 1}`
  - Row 1: `{8, 5, 2}`
  - Row 2: `{9, 6, 3}`

**Final Output:** `{{7, 4, 1}, {8, 5, 2}, {9, 6, 3}}`

### 4. Why This Works

Starting the inner transpose loop at `c = r + 1` swaps each off-diagonal pair `(r, c)` and `(c, r)` exactly once (avoiding double-swapping back to the original matrix).

### 5. Important Edge Cases & Follow-Ups

- **`1 x 1` matrix (`{{5}}`):** Both loops execute zero swaps, leaving `{{5}}` unchanged.
- **Follow-up — Other rotation angles in-place:**
  - **$90^\circ$ counter-clockwise:** Reverse each row first, then transpose (or transpose, then reverse columns top-to-bottom).
  - **$180^\circ$ rotation:** Reverse the row order (`reverse(matrix.begin(), matrix.end())`), then reverse each individual row.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(N^2)$ | Touches each of the $N^2$ elements once during transpose and once during row reversal. |
| **Space** | $O(1)$ | Performs all element swaps strictly in-place. |

> **Interview Pattern:** Matrix Symmetry Decomposition (`Transpose + Row Reverse` = $90^\circ$ CW). Far cleaner and less error-prone than 4-way layer index arithmetic.
