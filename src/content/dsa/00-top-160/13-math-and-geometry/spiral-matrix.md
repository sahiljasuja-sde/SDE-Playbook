---
title: Spiral Matrix
order: 144
subsection: "Math & Geometry"
difficulty: Medium
leetcode: https://leetcode.com/problems/spiral-matrix/
tags: [dsa, cpp, faang-160, math, matrix, simulation]
---

# LeetCode 54 — Spiral Matrix

**LeetCode:** [Spiral Matrix](https://leetcode.com/problems/spiral-matrix/)

## Problem

Given an `m x n` `matrix`, return *all elements of the `matrix` in spiral order*.

**Example:**
```text
Input:  matrix = {{1, 2, 3},
                  {4, 5, 6},
                  {7, 8, 9}}
Output: {1, 2, 3, 6, 9, 8, 7, 4, 5}
Explanation: Peel outer perimeter layers clockwise (top -> right -> bottom -> left) while shrinking boundaries.
```

---

## Optimal Approach: Four-Boundary Shrinking Simulation ($O(1)$ Auxiliary Space)

### 1. Core Intuition

Maintain four inward-shrinking bounding walls (`top = 0`, `bottom = rows - 1`, `left = 0`, `right = cols - 1`). In each iteration while `top <= bottom && left <= right`:
1. Traverse **left $\rightarrow$ right** along `top`, then `++top`.
2. Traverse **top $\rightarrow$ bottom** along `right`, then `--right`.
3. **Rectangular guard (`if (top <= bottom)`):** Traverse **right $\rightarrow$ left** along `bottom`, then `--bottom`.
4. **Rectangular guard (`if (left <= right)`):** Traverse **bottom $\rightarrow$ top** along `left`, then `++left`.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> spiralOrder(vector<vector<int>>& matrix) {
        int rows = static_cast<int>(matrix.size());
        int cols = static_cast<int>(matrix[0].size());

        vector<int> spiral;
        spiral.reserve(rows * cols);

        int top = 0;
        int bottom = rows - 1;
        int left = 0;
        int right = cols - 1;

        while (top <= bottom && left <= right) {
            // 1. Top row: left -> right
            for (int c = left; c <= right; ++c) {
                spiral.push_back(matrix[top][c]);
            }
            ++top;

            // 2. Right column: top -> bottom
            for (int r = top; r <= bottom; ++r) {
                spiral.push_back(matrix[r][right]);
            }
            --right;

            // 3. Bottom row: right -> left (if rows remain)
            if (top <= bottom) {
                for (int c = right; c >= left; --c) {
                    spiral.push_back(matrix[bottom][c]);
                }
                --bottom;
            }

            // 4. Left column: bottom -> top (if columns remain)
            if (left <= right) {
                for (int r = bottom; r >= top; --r) {
                    spiral.push_back(matrix[r][left]);
                }
                ++left;
            }
        }

        return spiral;
    }
};
```

### 3. Detailed Dry Run

**Input:** `matrix = {{1, 2, 3, 4}, {5, 6, 7, 8}, {9, 10, 11, 12}}` (`3 x 4`)

- **Pass 1 (`top=0, bottom=2, left=0, right=3`):**
  - Top row: `{1, 2, 3, 4}` (`top = 1`).
  - Right col: `{8, 12}` (`right = 2`).
  - Bottom row (`1 <= 2`): `{11, 10, 9}` (`bottom = 1`).
  - Left col (`0 <= 2`): `{5}` (`left = 1`).
- **Pass 2 (`top=1, bottom=1, left=1, right=2`):**
  - Top row: `{6, 7}` (`top = 2`).
  - Right col (`r = 2..1`): empty (`right = 1`).
  - `if (top <= bottom)` (`2 <= 1` false) $\rightarrow$ skipped!
  - `if (left <= right)` (`1 <= 1` true, `r = 1..2`): empty (`left = 2`).

**Final Output:** `{1, 2, 3, 4, 8, 12, 11, 10, 9, 5, 6, 7}`

### 4. Why This Works

The mid-loop checks `if (top <= bottom)` and `if (left <= right)` prevent single-row (`1 x N`) or single-column (`M x 1`) inner cores from being traversed twice in reverse after `++top` or `--right` collapses the remaining dimension.

### 5. Important Edge Cases & Follow-Ups

- **Single row (`{{1, 2, 3}}`) or single column (`{{1}, {2}, {3}}`):** Handled cleanly without duplicate elements thanks to the two mid-loop guards.
- **Follow-up — Spiral Matrix II (LC 59, generate `1..n^2`):** Uses the exact same four-wall loop, writing `val++` into `matrix[r][c]` instead of reading.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(M \cdot N)$ | Every cell in the $M \times N$ matrix is visited and appended once. |
| **Space** | $O(1)$ | Tracks only four integer wall boundaries (excluding the output vector). |

> **Interview Pattern:** Four-Wall Boundary Contraction (`top, bottom, left, right` with mid-cycle `top <= bottom` and `left <= right` guards).
