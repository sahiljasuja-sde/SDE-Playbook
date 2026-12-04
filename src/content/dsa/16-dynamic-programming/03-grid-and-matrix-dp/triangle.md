---
title: Triangle
order: 1020
difficulty: Medium
leetcode: https://leetcode.com/problems/triangle/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, grid-dp]
subsection: "Dynamic Programming - Grid and Matrix DP"
---

# LeetCode 120 — Triangle

**LeetCode:** [Triangle](https://leetcode.com/problems/triangle/)

## Problem

Given a `triangle` array, return *the minimum path sum from top to bottom*. For each step, you may move to an adjacent number of the row below (`triangle[r][c]` can move to `triangle[r + 1][c]` or `triangle[r + 1][c + 1]`).

**Example:**
```text
Input:  triangle = {{2}, {3, 4}, {6, 5, 7}, {4, 1, 8, 3}}
Output: 11
Explanation: Minimum path from top to bottom is 2 -> 3 -> 5 -> 1 = 11.
```

---

## Optimal Approach: Bottom-Up Apex-Convergence 1D DP ($O(n)$ Space)

### 1. Core Intuition

Evaluating **top-down** requires boundary checks on left/right triangle edges and a final `min_element` scan across the last row. Evaluating **bottom-up** from the base row `n - 1` up to the apex `0` eliminates *both*:
1. Initialize `vector<int> dp = triangle.back()` (size `n`).
2. For each row `r` from `n - 2` down to `0`, and each index `c` from `0` to `r`:
   $$\text{dp}[c] = \text{triangle}[r][c] + \min(\text{dp}[c],\; \text{dp}[c + 1])$$
3. Both `dp[c]` and `dp[c + 1]` always exist because row `r + 1` has `r + 2` elements, and the loop converges cleanly to a single answer `dp[0]`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int minimumTotal(vector<vector<int>>& triangle) {
        int n = static_cast<int>(triangle.size());
        vector<int> dp = triangle.back();

        for (int r = n - 2; r >= 0; --r) {
            for (int c = 0; c <= r; ++c) {
                dp[c] = triangle[r][c] + min(dp[c], dp[c + 1]);
            }
        }

        return dp[0];
    }
};
```

### 3. Detailed Dry Run

**Input:** `triangle = {{2}, {3, 4}, {6, 5, 7}, {4, 1, 8, 3}}`

- Init (`r = 3`): `dp = {4, 1, 8, 3}`.
- `r = 2`:
  - `c = 0`: `6 + min(4, 1) = 7`
  - `c = 1`: `5 + min(1, 8) = 6`
  - `c = 2`: `7 + min(8, 3) = 10` (`dp = {7, 6, 10, 3}`).
- `r = 1`:
  - `c = 0`: `3 + min(7, 6) = 9`
  - `c = 1`: `4 + min(6, 10) = 10` (`dp = {9, 10, 10, 3}`).
- `r = 0`:
  - `c = 0`: `2 + min(9, 10) = 11`.

**Final Output:** `11`

### 4. Why This Works

Updating `c` left-to-right reads `dp[c]` and `dp[c + 1]` from row `r + 1` before `dp[c + 1]` is overwritten in the next iteration `c + 1`, preserving exact in-place row compression.

### 5. Important Edge Cases & Follow-Ups

- **Single-row triangle (`triangle = {{-10}}`):** Outer loop does not execute and returns `-10`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n^2)$ | Processes $\frac{n(n + 1)}{2}$ triangle entries once. |
| **Space** | $O(n)$ | Uses a 1D vector of length `n` (number of rows). |

> **Interview Pattern:** Bottom-Up DAG Convergence (`for r = n - 2 down to 0: dp[c] = val + min(dp[c], dp[c + 1])`). Flipping top-down fan-out into bottom-up fan-in eliminates edge checks and final `min` scans.
