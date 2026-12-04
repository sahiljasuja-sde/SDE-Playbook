---
title: Set Matrix Zeroes
order: 7
subsection: "Arrays & Hashing"
difficulty: Medium
leetcode: https://leetcode.com/problems/set-matrix-zeroes/
tags: [dsa, cpp, faang-160, arrays, matrix]
---

# LeetCode 73 — Set Matrix Zeroes

**LeetCode:** [Set Matrix Zeroes](https://leetcode.com/problems/set-matrix-zeroes/)

## Problem

Given an $m \times n$ integer matrix, if an element is `0`, set its entire row and column to `0` **in-place** using **$O(1)$ auxiliary space**.

**Example:**
```text
Input:  matrix = {{1, 1, 1}, {1, 0, 1}, {1, 1, 1}}
Output: {{1, 0, 1}, {0, 0, 0}, {1, 0, 1}}
Explanation: Cell (1, 1) zeroes row 1 and column 1.
```

---

## Optimal Approach: First-Row / First-Column In-Place Marker Flags

### 1. Core Intuition

Instead of allocating `rowZero[m]` and `colZero[n]` arrays ($O(m + n)$ space), repurpose **row `0` and column `0` of `matrix` itself** as marker storage, using two booleans `firstRowZero` and `firstColZero` to remember whether row `0` or column `0` originally contained a `0`:
1. Scan row `0` and column `0` to set `firstRowZero` and `firstColZero`.
2. Scan inner cells `(r, c)` (`1 <= r < m`, `1 <= c < n`): if `matrix[r][c] == 0`, mark `matrix[r][0] = 0` and `matrix[0][c] = 0`.
3. Zero inner cells `(r, c)` whenever `matrix[r][0] == 0 || matrix[0][c] == 0`.
4. Finally, if `firstRowZero`, zero row `0`; if `firstColZero`, zero column `0`.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    void setZeroes(vector<vector<int>>& matrix) {
        int m = static_cast<int>(matrix.size());
        int n = static_cast<int>(matrix[0].size());

        bool firstRowZero = false;
        bool firstColZero = false;

        for (int c = 0; c < n; ++c) {
            if (matrix[0][c] == 0) {
                firstRowZero = true;
                break;
            }
        }
        for (int r = 0; r < m; ++r) {
            if (matrix[r][0] == 0) {
                firstColZero = true;
                break;
            }
        }

        for (int r = 1; r < m; ++r) {
            for (int c = 1; c < n; ++c) {
                if (matrix[r][c] == 0) {
                    matrix[r][0] = 0;
                    matrix[0][c] = 0;
                }
            }
        }

        for (int r = 1; r < m; ++r) {
            for (int c = 1; c < n; ++c) {
                if (matrix[r][0] == 0 || matrix[0][c] == 0) {
                    matrix[r][c] = 0;
                }
            }
        }

        if (firstRowZero) {
            for (int c = 0; c < n; ++c) matrix[0][c] = 0;
        }
        if (firstColZero) {
            for (int r = 0; r < m; ++r) matrix[r][0] = 0;
        }
    }
};
```

### 3. Detailed Dry Run

**Input:** `matrix = {{0, 1, 2, 0}, {3, 4, 5, 2}, {1, 3, 1, 5}}`

- `firstRowZero = true`, `firstColZero = true`.
- Inner cells contain no zeroes.
- Inner cells stay unchanged; then row `0` and col `0` are zeroed $\rightarrow$ `{{0, 0, 0, 0}, {0, 4, 5, 2}, {0, 3, 1, 5}}`.

### 4. Why This Works

Zeroing the interior submatrix `(1..m-1, 1..n-1)` **before** applying `firstRowZero` and `firstColZero` ensures the stored marker flags in row `0` and column `0` are never clobbered prematurely.

### 5. Important Edge Cases & Follow-Ups

- **`1 x N` or `M x 1` matrices:** Inner loops `1..m-1` and `1..n-1` are empty, and `firstRowZero` / `firstColZero` handle the single row/column cleanly.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(m \cdot n)$ | Constant number of passes over the $m \times n$ grid. |
| **Space** | $O(1)$ auxiliary | Uses only two boolean flags and the matrix's own first row/column. |

> **Interview Pattern:** In-Place Header Row/Column Flagging. Always separate `firstRowZero`/`firstColZero` so `(0, 0)` never conflates row-0 state with column-0 state.
src/content/dsa/faang-160/spiral-matrix.md   Markdown---
title: Spiral Matrix
order: 8
subsection: Arrays & Hashing
difficulty: Medium
leetcode: https://leetcode.com/problems/spiral-matrix/
tags: [dsa, cpp, faang-160, arrays, matrix]
---

# LeetCode 54 — Spiral Matrix

**LeetCode:** [Spiral Matrix](https://leetcode.com/problems/spiral-matrix/)

## Problem

Given an $m \times n$ `matrix`, return all elements of the matrix in **clockwise spiral order**.

**Example:**
```text
Input:  matrix = {{1, 2, 3}, {4, 5, 6}, {7, 8, 9}}
Output: {1, 2, 3, 6, 9, 8, 7, 4, 5}
Explanation: Peel outer perimeter clockwise (top -> right -> bottom -> left) and shrink boundaries inward.
```

---

## Optimal Approach: Four-Wall Shrinking Boundary Simulation

### 1. Core Intuition

Maintain four inclusive walls: `top = 0`, `bottom = m - 1`, `left = 0`, `right = n - 1`:
1. Traverse `top` row from `left` to `right`, then `++top`.
2. Traverse `right` column from `top` to `bottom`, then `--right`.
3. **Guard `if (top <= bottom)`:** Traverse `bottom` row from `right` down to `left`, then `--bottom`.
4. **Guard `if (left <= right)`:** Traverse `left` column from `bottom` down to `top`, then `++left`.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> spiralOrder(vector<vector<int>>& matrix) {
        int m = static_cast<int>(matrix.size());
        int n = static_cast<int>(matrix[0].size());

        vector<int> res;
        res.reserve(m * n);

        int top = 0, bottom = m - 1;
        int left = 0, right = n - 1;

        while (top <= bottom && left <= right) {
            for (int c = left; c <= right; ++c) {
                res.push_back(matrix[top][c]);
            }
            ++top;

            for (int r = top; r <= bottom; ++r) {
                res.push_back(matrix[r][right]);
            }
            --right;

            if (top <= bottom) {
                for (int c = right; c >= left; --c) {
                    res.push_back(matrix[bottom][c]);
                }
                --bottom;
            }

            if (left <= right) {
                for (int r = bottom; r >= top; --r) {
                    res.push_back(matrix[r][left]);
                }
                ++left;
            }
        }

        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `matrix = {{1, 2, 3, 4}, {5, 6, 7, 8}, {9, 10, 11, 12}}` (`3 x 4`)

- **Pass 1:** Top `{1,2,3,4}` (`top=1`), Right `{8,12}` (`right=2`), Bottom `{11,10,9}` (`bottom=1`), Left `{5}` (`left=1`).
- **Pass 2:** Top `{6,7}` (`top=2`), Right empty (`2..1`), `if (top <= bottom)` (`2 <= 1`) is **false** $\rightarrow$ prevents re-reading `{7, 6}`!

**Final Output:** `{1, 2, 3, 4, 8, 12, 11, 10, 9, 5, 6, 7}`

### 4. Why This Works

Checking `if (top <= bottom)` and `if (left <= right)` right before the reverse passes eliminates duplicate reads on rectangular matrices where rows and columns collapse at different rates.

### 5. Important Edge Cases & Follow-Ups

- **Single-row (`{{1, 2, 3}}`) or single-column (`{{1}, {2}, {3}}`) matrix:** Explicit boundary guards prevent double-traversing the lone row/column.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(m \cdot n)$ | Every cell in the $m \times n$ matrix is appended once. |
| **Space** | $O(1)$ auxiliary | Uses only four integer boundary variables besides the output array. |

> **Interview Pattern:** Four-Wall Shrinking Box with Return Guards (`if (top <= bottom)` / `if (left <= right)`).
