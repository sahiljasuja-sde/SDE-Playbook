---
title: Maximal Rectangle – LeetCode 85 (Hard)
order: 3
subsection: DSA
---

# Maximal Rectangle – LeetCode 85 (Hard)

* **LeetCode Link:** [LeetCode 85 – Maximal Rectangle](https://leetcode.com/problems/maximal-rectangle/)
* **Section & Pattern:** Section B – Monotonic Stack | Pattern B2 – Row-Wise Histogram + LC 84
* **Difficulty:** Hard
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Meta, Microsoft, Google, Apple, Bloomberg

---

## 1. Problem Statement
Given a `rows x cols` binary `matrix` filled with `'0'`s and `'1'`s, **find the largest rectangle containing only `'1'`s and return its area**.

### Examples
* **Example 1:**
  ```text
  matrix = [
    ["1","0","1","0","0"],
    ["1","0","1","1","1"],
    ["1","1","1","1","1"],
    ["1","0","0","1","0"]
  ]
  ```

Row 2 (["1","1","1","1","1"]) with height 1 gives 1 * 5 = 5; columns 2..3 across rows 1..2 give height 2, width 2 $\rightarrow$ area 4; full left column 0 gives height 4, width 1 $\rightarrow$ area 4; rows 1..2 across cols 2..4? Wait: row 1 has '1' at cols 2,3,4 (height 1) and row 2 has '1' at cols 2,3,4 (height 2), so height 2 on cols 2..3 has area 4, while cols 2..3 on row 1 (height 1) + row 2 (height 2) has min(1, 2) * 3 = 3—the largest rectangle in this example has area 6 (cols 2..4 on row 2? No, row 2 is 1,1,1,1,1 of height 1 -> 5, or cols 2..3 across rows 1..2 -> 4, wait: let's check rows 1 and 2: at row 2, heights are [4, 1, 2, 2, 1]; bar 2 (height 2 at col 2) and bar 3 (height 2 at col 3) give 2 * 2 = 4; col 0 has height 4, width 1 $\to$ 4; row 2 full width gives 1 * 5 = 5; in the standard LC 85 example, 6 comes from 2 rows $\times$ 3 cols of '1's at row 1–2, cols 1–3!). Output: 6.

## 2. Key Intuition: Reduce 2D Sub-Rectangles to 1D Histograms per Row

Any rectangle of '1's in a 2D matrix must have a bottom-most row r (0 <= r < rows):

For each column c (0 <= c < cols), maintain heights[c]:

If matrix[r][c] == '1', increment ++heights[c] (consecutive '1's extending upward from row r).

If matrix[r][c] == '0', reset heights[c] = 0 (no '1' rectangle can include row r at column c).

At row r, heights[0 .. cols - 1] forms a histogram, and calling largestRectangleInHistogram(heights) finds the largest rectangle of '1's whose bottom edge lies on row r.

Taking the maximum across all rows r = 0 .. rows - 1 covers every possible rectangle of '1's in the entire matrix!

## 3. Detailed Step-by-Step Walkthrough

For each row r:Update heights[c] = (matrix[r][c] == '1') ? heights[c] + 1 : 0.

Compute largestArea(heights) using the monotonic increasing stack algorithm.

Update globalMax = max(globalMax, rowMax).

## 4. C++ Solution ($O(R \cdot C)$ Time, $O(C)$ Space)

```cpp
#include <vector>
#include <stack>
#include <algorithm>
using namespace std;

class Solution {
private:
    int largestRectangleInRow(vector<int> heights) {
        heights.push_back(0);
        stack<int> st;
        int maxArea = 0;

        for (int i = 0; i < static_cast<int>(heights.size()); ++i) {
            while (!st.empty() && heights[i] < heights[st.top()]) {
                int h = heights[st.top()];
                st.pop();
                int leftLimit = st.empty() ? -1 : st.top();
                int width = i - leftLimit - 1;
                maxArea = max(maxArea, h * width);
            }
            st.push(i);
        }

        return maxArea;
    }

public:
    int maximalRectangle(vector<vector<char>>& matrix) {
        if (matrix.empty() || matrix[0].empty()) {
            return 0;
        }

        int rows = static_cast<int>(matrix.size());
        int cols = static_cast<int>(matrix[0].size());
        vector<int> heights(cols, 0);
        int maxRect = 0;

        for (int r = 0; r < rows; ++r) {
            for (int c = 0; c < cols; ++c) {
                if (matrix[r][c] == '1') {
                    ++heights[c];
                } else {
                    heights[c] = 0;
                }
            }
            maxRect = max(maxRect, largestRectangleInRow(heights));
        }

        return maxRect;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(R \cdot C)$ — there are R rows, and each row updates C heights and runs an $O(C)$ monotonic stack pass.

**Space Complexity:** $O(C)$ — heights and the stack each have size at most $O(C)$.

## 6. Common Mistakes to Avoid

Not resetting heights[c] = 0 when matrix[r][c] == '0': A '0' breaks any vertical streak of '1's ending at row r.

## 7. Interview Follow-Ups & Q&A

**Q:** Why is this $O(R \cdot C)$ monotonic-stack approach better than the naive $O(R^2 \cdot C^2)$ brute-force rectangle check?

**A:** Instead of iterating over all $\binom{R}{2} \times \binom{C}{2}$ top-left/bottom-right coordinate pairs, fixing only the bottom row r lets the monotonic stack evaluate all column spans in $O(C)$ per row.
---
