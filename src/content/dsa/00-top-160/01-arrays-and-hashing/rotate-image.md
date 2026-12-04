---
title: Rotate Image
order: 9
subsection: "Arrays & Hashing"
difficulty: Medium
leetcode: https://leetcode.com/problems/rotate-image/
tags: [dsa, cpp, faang-160, arrays, matrix]
---

# LeetCode 48 — Rotate Image

**LeetCode:** [Rotate Image](https://leetcode.com/problems/rotate-image/)

## Problem

Given an $n \times n$ 2D `matrix` representing an image, rotate the image by **90 degrees clockwise in-place** without allocating another 2D matrix.

**Example:**
```text
Input:  matrix = {{1, 2, 3}, {4, 5, 6}, {7, 8, 9}}
Output: {{7, 4, 1}, {8, 5, 2}, {9, 6, 3}}
Explanation: Transpose across the main diagonal, then reverse each row horizontally.
```

---

## Optimal Approach: Main-Diagonal Transpose + Horizontal Row Reverse

### 1. Core Intuition

A 90-degree clockwise rotation maps `(r, c) -> (c, n - 1 - r)`, which decomposes cleanly into two elementary in-place matrix operations:
1. **Transpose:** Swap `matrix[r][c]` with `matrix[c][r]` for all `0 <= r < c < n`, mapping `(r, c) -> (c, r)`.
2. **Reverse each row:** Reverse `matrix[r]` horizontally (`(c, r) -> (c, n - 1 - r)`).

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

        for (int r = 0; r < n; ++r) {
            for (int c = r + 1; c < n; ++c) {
                swap(matrix[r][c], matrix[c][r]);
            }
        }

        for (int r = 0; r < n; ++r) {
            reverse(matrix[r].begin(), matrix[r].end());
        }
    }
};
```

### 3. Detailed Dry Run

**Input:** `matrix = {{1, 2, 3}, {4, 5, 6}, {7, 8, 9}}`

1. **After Transpose (`c > r`):** `{{1, 4, 7}, {2, 5, 8}, {3, 6, 9}}`.
2. **After Reversing Each Row:** `{{7, 4, 1}, {8, 5, 2}, {9, 6, 3}}`.

### 4. Why This Works

Restricting the transpose inner loop to `c = r + 1 .. n - 1` swaps each off-diagonal pair once rather than swapping twice back to its original position.

### 5. Important Edge Cases & Follow-Ups

- **Follow-up — 90 degrees counter-clockwise (`(r, c) -> (n - 1 - c, r)`):** Reverse each row **first**, then transpose (or transpose first, then reverse columns).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n^2)$ | Touches each cell of the $n \times n$ matrix a constant number of times. |
| **Space** | $O(1)$ auxiliary | Mutates `matrix` strictly in-place. |

> **Interview Pattern:** Symmetry Factorization (`Clockwise 90° = Transpose + Row Reverse`). Decompose rigid grid rotations into reflection compositions.
