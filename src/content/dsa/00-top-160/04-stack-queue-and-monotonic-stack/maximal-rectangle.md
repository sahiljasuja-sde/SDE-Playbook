---
title: Maximal Rectangle
order: 42
subsection: "Stack, Queue & Monotonic"
difficulty: Hard
leetcode: https://leetcode.com/problems/maximal-rectangle/
tags: [dsa, cpp, faang-160, monotonic-stack, matrix, dynamic-programming]
---

# LeetCode 85 — Maximal Rectangle

**LeetCode:** [Maximal Rectangle](https://leetcode.com/problems/maximal-rectangle/)

## Problem

Given a `rows x cols` binary `matrix` filled with `'0'`s and `'1'`s, find the **largest rectangle containing only `'1'`s** and return its area.

**Example:**
```text
Input:  matrix = {{'1','0','1','0','0'},
                  {'1','0','1','1','1'},
                  {'1','1','1','1','1'},
                  {'1','0','0','1','0'}}
Output: 6
Explanation: Treating each row as the base of a cumulative 1s histogram reduces the 2D grid to LC 84 row by row.
```

---

## Optimal Approach: Row-by-Row Cumulative Histogram + LC 84 Monotonic Stack

### 1. Core Intuition

Any axis-aligned rectangle of `'1'`s rests on some bottom row `r`. Maintain a 1D array `heights[cols]` storing the number of consecutive `'1'`s directly above `(r, c)`:
1. For each row `r`:
   - Update each column `c`: `heights[c] = (matrix[r][c] == '1') ? heights[c] + 1 : 0`.
   - Run the $O(\text{cols})$ **Largest Rectangle in Histogram (LC 84)** monotonic increasing stack algorithm on `heights` and update `maxArea`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <stack>
#include <vector>
using namespace std;

class Solution {
    static int largestRectangleArea(const vector<int>& heights) {
        int n = static_cast<int>(heights.size());
        stack<int> st;
        int best = 0;

        for (int i = 0; i <= n; ++i) {
            int currH = (i == n) ? 0 : heights[i];
            while (!st.empty() && currH < heights[st.top()]) {
                int h = heights[st.top()];
                st.pop();
                int width = st.empty() ? i : (i - st.top() - 1);
                best = max(best, h * width);
            }
            st.push(i);
        }

        return best;
    }

public:
    int maximalRectangle(vector<vector<char>>& matrix) {
        if (matrix.empty() || matrix[0].empty()) return 0;

        int cols = static_cast<int>(matrix[0].size());
        vector<int> heights(cols, 0);
        int maxArea = 0;

        for (const auto& row : matrix) {
            for (int c = 0; c < cols; ++c) {
                heights[c] = (row[c] == '1') ? heights[c] + 1 : 0;
            }
            maxArea = max(maxArea, largestRectangleArea(heights));
        }

        return maxArea;
    }
};
```

### 3. Detailed Dry Run

**Input:** `matrix` from the example above (`4 x 5`)

- Row 0: `heights = {1, 0, 1, 0, 0}` $\rightarrow$ `maxArea = 1`
- Row 1: `heights = {2, 0, 2, 1, 1}` $\rightarrow$ `maxArea = 3`
- Row 2: `heights = {3, 1, 3, 2, 2}` $\rightarrow$ columns `2..4` of height `2` yield `2 * 3 = 6` $\rightarrow$ `maxArea = 6`
- Row 3: `heights = {4, 0, 0, 3, 0}` $\rightarrow$ `maxArea = 6`

**Final Output:** `6`

### 4. Why This Works

Every maximal `'1'`-rectangle has a unique bottom edge at some row `r`, so sweeping `r` from `0` to `rows - 1` and solving the 1D histogram at each row explores every possible maximal rectangle without $O(M^2 N^2)$ enumeration.

### 5. Important Edge Cases & Follow-Ups

- **All `'0'`s matrix:** `heights` stays all zeroes and `maxArea` returns `0`.
- **Follow-up — 1D DP height/left/right boundary arrays:** Achieves identical $O(M \cdot N)$ time and $O(N)$ space without a stack by maintaining `leftBound[c]` and `rightBound[c]` per row.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(M \cdot N)$ | Runs an $O(N)$ histogram pass for each of the $M$ rows. |
| **Space** | $O(N)$ | Uses a single `heights` array and stack of size $O(N)$ (`N = cols`). |

> **Interview Pattern:** 2D-to-1D Skyline Reduction (`heights[c] = cell == '1' ? heights[c] + 1 : 0` + LC 84). Classic dimensional reduction for 2D binary submatrix optimization.
