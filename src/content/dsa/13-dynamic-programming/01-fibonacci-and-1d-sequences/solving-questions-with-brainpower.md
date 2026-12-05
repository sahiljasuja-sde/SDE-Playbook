---
title: Solving Questions With Brainpower
order: 1008
difficulty: Medium
leetcode: https://leetcode.com/problems/solving-questions-with-brainpower/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, arrays]
subsection: "Dynamic Programming - Fibonacci and 1D Sequences"
---

# LeetCode 2140 — Solving Questions With Brainpower

**LeetCode:** [Solving Questions With Brainpower](https://leetcode.com/problems/solving-questions-with-brainpower/)

## Problem

You are given a **0-indexed** 2D integer array `questions` where `questions[i] = [points_i, brainpower_i]`. You must process the questions **in order** (starting from question `0`) and make a decision whether to **solve** or **skip** each question. Solving question `i` earns `points_i` points, **but** you will be **unable to solve** each of the next `brainpower_i` questions. Return the **maximum points** you can earn for the exam.

**Example:**
```text
Input:  questions = {{3, 2}, {4, 3}, {4, 4}, {2, 5}}
Output: 5
Explanation: Solve question 0 (3 pts), skip questions 1 and 2 (brainpower = 2), then solve question 3 (2 pts) -> 5 pts total.
```

---

## Optimal Approach: Right-to-Left Suffix Jump DP ($O(n)$)

### 1. Core Intuition

Solving question `i` jumps forward to index `nextIdx = i + brainpower_i + 1`, whereas skipping advances to `i + 1`. Because every decision transitions strictly **to a larger index**, evaluating **right-to-left (`i = n - 1` down to `0`)** ensures all future states `dp[i + 1]` and `dp[nextIdx]` are already finalized:
$$\text{dp}[i] = \max\Big(\text{points}_i + \text{dp}[\min(n,\; i + \text{brainpower}_i + 1)],\;\; \text{dp}[i + 1]\Big)$$
with sentinel base case `dp[n] = 0` and 64-bit `long long` storage to prevent sum overflow.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    long long mostPoints(vector<vector<int>>& questions) {
        int n = static_cast<int>(questions.size());
        vector<long long> dp(n + 1, 0);

        for (int i = n - 1; i >= 0; --i) {
            long long points = questions[i][0];
            int jump = questions[i][1];
            int nextIdx = min(n, i + jump + 1);

            long long solvePts = points + dp[nextIdx];
            long long skipPts = dp[i + 1];
            dp[i] = max(solvePts, skipPts);
        }

        return dp[0];
    }
};
```

### 3. Detailed Dry Run

**Input:** `questions = {{3, 2}, {4, 3}, {4, 4}, {2, 5}}` (`n = 4`, `dp = {0, 0, 0, 0, 0}`)

- `i = 3 ({2, 5})`: `nextIdx = min(4, 3 + 5 + 1) = 4` $\rightarrow$ `dp[3] = max(2 + dp[4], dp[4]) = 2`.
- `i = 2 ({4, 4})`: `nextIdx = min(4, 2 + 4 + 1) = 4` $\rightarrow$ `dp[2] = max(4 + dp[4], dp[3]) = max(4, 2) = 4`.
- `i = 1 ({4, 3})`: `nextIdx = min(4, 1 + 3 + 1) = 4` $\rightarrow$ `dp[1] = max(4 + dp[4], dp[2]) = max(4, 4) = 4`.
- `i = 0 ({3, 2})`: `nextIdx = min(4, 0 + 2 + 1) = 3` $\rightarrow$ `dp[0] = max(3 + dp[3], dp[1]) = max(3 + 2, 4) = 5`.

**Final Output:** `5`

### 4. Why This Works

Iterating backward (`n - 1 -> 0`) converts variable forward cooldown jumps into direct $O(1)$ array lookups without needing binary search or priority queues, while `min(n, i + jump + 1)` prevents signed overflow if `i + jump + 1` approaches `INT_MAX` (safe since `jump <= 10^5`).

### 5. Important Edge Cases & Follow-Ups

- **Large point sums (`10^5` questions × `10^5` points = `10^10`):** Using `vector<long long>` prevents 32-bit signed integer overflow.
- **Follow-up — Weighted Job Scheduling (LC 1235):** When intervals have arbitrary non-uniform end times instead of fixed index offsets `i + jump + 1`, sort jobs by start time and locate `nextIdx` via `lower_bound` in $O(n \log n)$ time.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single reverse pass computing each `dp[i]` in $O(1)$ time. |
| **Space** | $O(n)$ | Suffix DP array of size `n + 1`. |

> **Interview Pattern:** Reverse Suffix Take-or-Skip with Variable Cooldown Jump (`dp[i] = max(pts + dp[min(n, i + skip + 1)], dp[i + 1])`).
