---
title: Find the Longest Valid Obstacle Course at Each Position
order: 1052
difficulty: Hard
leetcode: https://leetcode.com/problems/find-the-longest-valid-obstacle-course-at-each-position/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, lis, binary-search]
subsection: "Dynamic Programming - Longest Increasing Subsequence"
---

# LeetCode 1964 — Find the Longest Valid Obstacle Course at Each Position

**LeetCode:** [Find the Longest Valid Obstacle Course at Each Position](https://leetcode.com/problems/find-the-longest-valid-obstacle-course-at-each-position/)

## Problem

You want to build some obstacle courses. You are given a **0-indexed** integer array `obstacles` of length `n`, where `obstacles[i]` describes the height of the $i$-th obstacle. For every index `i` between `0` and `n - 1` (**inclusive**), find the length of the **longest obstacle course** in `obstacles` such that:
- You choose any number of obstacles between `0` and `i` **inclusive**,
- You **must include** the $i$-th obstacle in the course,
- You must put the chosen obstacles in the same order as they appear in `obstacles`, and
- Every obstacle (except the first) is **taller than or the same height as** the obstacle immediately before it (`<=`).

Return *an array `ans` of length `n`, where `ans[i]` is the length of the longest obstacle course for index `i`*.

**Example:**
```text
Input:  obstacles = {1, 2, 3, 2}
Output: {1, 2, 3, 3}
Explanation: At index 3 (height 2), {1, 2, 2} is a valid non-decreasing course of length 3.
```

---

## Optimal Approach: Non-Decreasing Patience Sorting (`upper_bound`) ($O(n \log n)$)

### 1. Core Intuition

This problem asks for the **Longest Non-Decreasing Subsequence (`<=`) ending at every index `i`**:
- Because equal heights are allowed (`prev <= curr`), binary-search `tails` using **`upper_bound(tails.begin(), tails.end(), h)`** (the first element strictly greater than `h`).
- Let `idx = upper_bound(...) - tails.begin()`: `h` can safely be appended after all `idx` elements in `tails[0 .. idx - 1]` (all `<= h`), forming a non-decreasing course of length **`idx + 1`** ending at `i`!
- Update `tails[idx] = h` (or `tails.push_back(h)` if `idx == tails.size()`) and record `ans[i] = idx + 1`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> longestObstacleCourseAtEachPosition(vector<int>& obstacles) {
        int n = static_cast<int>(obstacles.size());
        vector<int> ans(n);
        vector<int> tails;
        tails.reserve(n);

        for (int i = 0; i < n; ++i) {
            int h = obstacles[i];
            auto it = upper_bound(tails.begin(), tails.end(), h);
            int idx = static_cast<int>(it - tails.begin());

            if (it == tails.end()) {
                tails.push_back(h);
            } else {
                *it = h;
            }

            ans[i] = idx + 1;
        }

        return ans;
    }
};
```

### 3. Detailed Dry Run

**Input:** `obstacles = {3, 1, 5, 6, 4, 2}`

- `i = 0 (3)`: `idx = 0`, `tails = {3}`, `ans[0] = 1`.
- `i = 1 (1)`: `upper_bound(1)` $\rightarrow$ `idx = 0`, `tails = {1}`, `ans[1] = 1`.
- `i = 2 (5)`: `upper_bound(5)` $\rightarrow$ `idx = 1`, `tails = {1, 5}`, `ans[2] = 2`.
- `i = 3 (6)`: `upper_bound(6)` $\rightarrow$ `idx = 2`, `tails = {1, 5, 6}`, `ans[3] = 3`.
- `i = 4 (4)`: `upper_bound(4)` $\rightarrow$ `idx = 1`, `tails = {1, 4, 6}`, `ans[4] = 2`.
- `i = 5 (2)`: `upper_bound(2)` $\rightarrow$ `idx = 1`, `tails = {1, 2, 6}`, `ans[5] = 2`.

**Final Output:** `{1, 1, 2, 3, 2, 2}`

### 4. Why This Works

`upper_bound` skips past all elements equal to `h` in `tails`, ensuring equal elements extend the chain (`idx + 1` grows) while strictly larger elements get replaced with the smaller tail `h`.

### 5. Important Edge Cases & Follow-Ups

- **All equal heights (`obstacles = {5, 5, 5}`):** `upper_bound(5)` always returns `tails.end()`, producing `{1, 2, 3}`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \log n)$ | Executes one `upper_bound` binary search per obstacle. |
| **Space** | $O(n)$ | Stores `tails` and output array `ans` of length `n`. |

> **Interview Pattern:** Prefix-Ending Non-Decreasing LIS (`idx = upper_bound(tails, h) - tails.begin(); ans[i] = idx + 1;`).
