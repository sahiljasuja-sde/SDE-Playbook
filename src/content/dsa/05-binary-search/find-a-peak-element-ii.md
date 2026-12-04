---
title: Find a Peak Element II
order: 26
subsection: Binary Search
difficulty: Medium
leetcode: https://leetcode.com/problems/find-a-peak-element-ii/
tags: [dsa, cpp, binary-search, matrix, peak-finding]
---

# LeetCode 1901 — Find a Peak Element II

**LeetCode:** [Find a Peak Element II](https://leetcode.com/problems/find-a-peak-element-ii/)

## Problem

A **2D peak element** in an `m x n` grid `mat` is an element that is strictly greater than all of its adjacent neighbors (up, down, left, right), where the perimeter is surrounded by `-1`s. No two adjacent cells are equal. Return `{row, col}` of any 2D peak in $O(m \log n)$ or $O(n \log m)$ time.

**Example:**
```text
Input:  mat = {{10, 20, 15},
               {21, 30, 14},
               {7,  16, 32}}
Output: {1, 1}
Explanation: mat[1][1] = 30 is strictly greater than 20, 16, 21, and 14.
```

---

## Optimal Approach: Binary Search on Columns + Column Maximum Scan

### 1. Core Intuition

Binary search across columns `[lowCol, highCol]`:
1. Pick `midCol = lowCol + (highCol - lowCol) / 2` and find the row index `maxRow` with the **largest element in column `midCol`**.
2. Because `mat[maxRow][midCol]` is already the maximum of its entire column, it is automatically strictly greater than its **top** and **bottom** neighbors!
3. Now compare `mat[maxRow][midCol]` against its **left** (`midCol - 1`) and **right** (`midCol + 1`) neighbors:
   - If larger than both, `{maxRow, midCol}` is a 2D peak—return it!
   - If `rightVal > mat[maxRow][midCol]`, step right (`lowCol = midCol + 1`); any larger peak reachable by climbing upward from `(maxRow, midCol + 1)` cannot cross back into `midCol` because every cell in `midCol` is $\le mat[maxRow][midCol] &lt; rightVal$.
   - Otherwise, step left (`highCol = midCol - 1`).

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> findPeakGrid(vector<vector<int>>& mat) {
        int rows = static_cast<int>(mat.size());
        int cols = static_cast<int>(mat[0].size());

        int lowCol = 0;
        int highCol = cols - 1;

        while (lowCol <= highCol) {
            int midCol = lowCol + (highCol - lowCol) / 2;

            // Find the global maximum element in midCol
            int maxRow = 0;
            for (int r = 1; r < rows; ++r) {
                if (mat[r][midCol] > mat[maxRow][midCol]) {
                    maxRow = r;
                }
            }

            int leftVal = (midCol > 0) ? mat[maxRow][midCol - 1] : -1;
            int rightVal = (midCol + 1 < cols) ? mat[maxRow][midCol + 1] : -1;

            if (mat[maxRow][midCol] > leftVal && mat[maxRow][midCol] > rightVal) {
                return {maxRow, midCol};
            } else if (rightVal > mat[maxRow][midCol]) {
                lowCol = midCol + 1;
            } else {
                highCol = midCol - 1;
            }
        }

        return {-1, -1};
    }
};
```

### 3. Detailed Dry Run

**Input:** `mat = {{10, 20, 15}, {21, 30, 14}, {7, 16, 32}}` (`3 x 3`)

- **Step 1:** `lowCol = 0, highCol = 2` $\rightarrow$ `midCol = 1`.
  - Column `1` values: `{20, 30, 16}` $\rightarrow$ `maxRow = 1` (`mat[1][1] = 30`).
  - `leftVal = mat[1][0] = 21`, `rightVal = mat[1][2] = 14`.
  - `30 > 21 && 30 > 14` is `true` $\rightarrow$ immediately return `{1, 1}`.

### 4. Why This Works

Selecting the column maximum establishes a "wall" in `midCol` whose height is at most `mat[maxRow][midCol]`. Stepping toward a strictly taller horizontal neighbor guarantees that an ascending path in that half-grid can never re-enter `midCol` and must terminate at a valid 2D peak inside that half.

### 5. Important Edge Cases

- **Single column (`cols == 1`):** `leftVal = -1, rightVal = -1`, immediately returns `{maxRow, 0}`.
- **Single row (`rows == 1`):** Reduces to 1D peak finding.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(m \log n)$ | $O(\log n)$ column steps, each scanning $m$ rows (can also bisect rows for $O(n \log m)$). |
| **Space** | $O(1)$ | Constant scalar variables. |

&gt; **Interview Pattern:** 2D Peak Finding via Column-Maximum Bisection. Eliminate 2 of the 4 neighbor checks by picking the column maximum, then apply 1D gradient comparison horizontally.
