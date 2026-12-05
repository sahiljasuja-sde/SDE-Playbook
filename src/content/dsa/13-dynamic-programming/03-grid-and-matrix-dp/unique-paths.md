---
title: Unique Paths
order: 1017
difficulty: Medium
leetcode: https://leetcode.com/problems/unique-paths/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, grid-dp, combinatorics]
subsection: "Dynamic Programming - Grid and Matrix DP"
---

# LeetCode 62 — Unique Paths

**LeetCode:** [Unique Paths](https://leetcode.com/problems/unique-paths/)

## Problem

There is a robot on an `m x n` grid. The robot is initially located at the **top-left corner** (`grid[0][0]`). The robot tries to move to the **bottom-right corner** (`grid[m - 1][n - 1]`). The robot can only move either **down** or **right** at any point in time. Given the two integers `m` and `n`, return *the number of possible unique paths that the robot can take to reach the bottom-right corner*.

**Example:**
```text
Input:  m = 3, n = 7
Output: 28
Explanation: Every cell (r, c) is reachable only from above (r - 1, c) or from the left (r, c - 1).
```

---

## Optimal Approach: Single-Row Rolling Grid DP ($O(n)$ Space)

### 1. Core Intuition

Since the robot only steps **down** or **right**, the number of ways to reach cell `(r, c)` equals the sum of ways to reach its top neighbor `(r - 1, c)` and its left neighbor `(r, c - 1)`:
$$\text{dp}[r][c] = \text{dp}[r - 1][c] + \text{dp}[r][c - 1]$$
Because every cell in row `0` and column `0` has strictly `1` straight-line path, initialize a single 1D row `vector<int> dp(n, 1)` and update left-to-right for rows `1 .. m - 1`: `dp[c] += dp[c - 1]`.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int uniquePaths(int m, int n) {
        vector<int> dp(n, 1);

        for (int r = 1; r < m; ++r) {
            for (int c = 1; c < n; ++c) {
                dp[c] += dp[c - 1];
            }
        }

        return dp[n - 1];
    }
};
```

### 3. Detailed Dry Run

**Input:** `m = 3, n = 3`

- Init (`r = 0`): `dp = {1, 1, 1}`.
- `r = 1`:
  - `c = 1`: `dp[1] = 1 + 1 = 2`
  - `c = 2`: `dp[2] = 1 + 2 = 3` (`dp = {1, 2, 3}`).
- `r = 2`:
  - `c = 1`: `dp[1] = 2 + 1 = 3`
  - `c = 2`: `dp[2] = 3 + 3 = 6` (`dp = {1, 3, 6}`).

**Final Output:** `6`

### 4. Why This Works

When updating `dp[c]` in-place from left to right, `dp[c]` before assignment holds the top cell `dp[r - 1][c]`, while `dp[c - 1]` already holds the updated left cell `dp[r][c - 1]`.

### 5. Important Edge Cases & Follow-Ups

- **`1 x N` or `M x 1` grid:** Outer or inner loop runs `0` times and returns `1`.
- **Follow-up — $O(\min(m, n))$ Math / Combinatorics:** Every path takes `(m - 1)` down moves and `(n - 1)` right moves in some order, so the answer is $\binom{m + n - 2}{m - 1}$ in $O(\min(m, n))$ time and $O(1)$ space.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(m \cdot n)$ | Evaluates each grid cell once. |
| **Space** | $O(n)$ | Compresses the $m \times n$ DP table into a single 1D row of width `n`. |

> **Interview Pattern:** Additive Grid Walk (`dp[c] += dp[c - 1]`). Swap `m` and `n` if `m < n` to tighten space to $O(\min(m, n))$.
