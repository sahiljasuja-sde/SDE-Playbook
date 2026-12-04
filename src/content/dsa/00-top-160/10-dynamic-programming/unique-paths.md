---
title: Unique Paths
order: 115
subsection: "Dynamic Programming"
difficulty: Medium
leetcode: https://leetcode.com/problems/unique-paths/
tags: [dsa, cpp, faang-160, dynamic-programming, math, combinatorics]
---

# LeetCode 62 — Unique Paths

**LeetCode:** [Unique Paths](https://leetcode.com/problems/unique-paths/)

## Problem

There is a robot on an `m x n` grid initially located at the top-left corner `(0, 0)`. The robot tries to move to the bottom-right corner `(m - 1, n - 1)`, and can only move either **down** or **right** at any point in time. Return the **number of possible unique paths** that the robot can take to reach the bottom-right corner.

**Example:**
```text
Input:  m = 3, n = 7
Output: 28
Explanation: Rolling 1D row DP updates dp[c] += dp[c - 1] in O(min(m, n)) space.
```

---

## Optimal Approach: Rolling 1D Grid Dynamic Programming ($O(\min(m, n))$ Space)

### 1. Core Intuition

Every cell `(r, c)` can only be entered from directly above `(r - 1, c)` or directly from the left `(r, c - 1)`:
$$\text{dp}[r][c] = \text{dp}[r - 1][c] + \text{dp}[r][c - 1]$$
Notice that in a 1D array `dp` of length `cols` initialized to all `1`s (representing row `0`, where every cell has 1 straight-right path), updating `dp[c] += dp[c - 1]` left-to-right adds the updated left neighbor (`dp[c - 1]`) to the existing top neighbor (`dp[c]`) in-place! Swap `m` and `n` if `m < n` so the 1D buffer uses $O(\min(m, n))$ space.

### 2. Optimal C++ Solution

```cpp
#include <utility>
#include <vector>
using namespace std;

class Solution {
public:
    int uniquePaths(int m, int n) {
        if (m < n) swap(m, n); // Ensure n = min(m, n) for O(min(m, n)) space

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

- Init (Row 0): `dp = {1, 1, 1}`.
- Row 1 (`r = 1`): `dp[1] += 1 -> 2`, `dp[2] += 2 -> 3` $\rightarrow$ `dp = {1, 2, 3}`.
- Row 2 (`r = 2`): `dp[1] += 1 -> 3`, `dp[2] += 3 -> 6` $\rightarrow$ `dp = {1, 3, 6}`.
- Returns `dp[2] = 6`.

**Final Output:** `6`

### 4. Why This Works

`dp[0]` remains `1` throughout every row (only 1 straight-down path along column `0`), and left-to-right updates cleanly accumulate top + left paths without allocating an $m \times n$ matrix.

### 5. Important Edge Cases & Follow-Ups

- **`1 x N` or `M x 1` grid:** Outer loop runs 0 times and returns `1`.
- **Follow-up — $O(\min(m, n))$ time and $O(1)$ space Combinatorics:** Every path consists of `m - 1` Down moves and `n - 1` Right moves, so the answer is the binomial coefficient $\binom{m + n - 2}{m - 1}$, computable via iterative multiplication/division in $O(\min(m, n))$ time and $O(1)$ space.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(m \cdot n)$ | Fills $m \cdot n$ grid states using simple integer additions. |
| **Space** | $O(\min(m, n))$ | Single 1D array sized to the smaller grid dimension. |

> **Interview Pattern:** Rolling 1D Grid Compression (`dp[c] += dp[c - 1]`). Mention the $\binom{m + n - 2}{m - 1}$ combinatorial closed form for $O(1)$ space, while noting that 1D DP generalizes directly when obstacles are added (LC 63).
