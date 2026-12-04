---
title: Non-overlapping Intervals
order: 75
subsection: "Heaps & Intervals"
difficulty: Medium
leetcode: https://leetcode.com/problems/non-overlapping-intervals/
tags: [dsa, cpp, faang-160, intervals, greedy, sorting]
---

# LeetCode 435 — Non-overlapping Intervals

**LeetCode:** [Non-overlapping Intervals](https://leetcode.com/problems/non-overlapping-intervals/)

## Problem

Given an array of `intervals` where `intervals[i] = [start_i, end_i]`, return the **minimum number of intervals you need to remove** to make the rest of the intervals non-overlapping. Note that intervals that only touch at a point (e.g., `[1, 2]` and `[2, 3]`) are **non-overlapping**.

**Example:**
```text
Input:  intervals = {{1, 2}, {2, 3}, {3, 4}, {1, 3}}
Output: 1
Explanation: Removing {1, 3} leaves {1, 2}, {2, 3}, and {3, 4}, which are mutually non-overlapping.
```

---

## Optimal Approach: Greedy Earliest-Finish-Time Activity Selection

### 1. Core Intuition

Minimizing the number of intervals **removed** is equivalent to maximizing the number of non-overlapping intervals **kept** (`minRemovals = n - maxKept`):
1. Sort `intervals` by **end time ascending** (`a[1] < b[1]`). Choosing the interval that finishes earliest leaves the maximum possible room on the timeline for all future intervals!
2. Greedily select `intervals[0]` (`kept = 1`, `prevEnd = intervals[0][1]`).
3. For each subsequent interval `[start, end]`:
   - If `start >= prevEnd`, it does not overlap—keep it (`++kept`, `prevEnd = end`).
   - Otherwise, discard it (keeping the earlier-finishing `prevEnd`).
4. Return `n - kept`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int eraseOverlapIntervals(vector<vector<int>>& intervals) {
        int n = static_cast<int>(intervals.size());
        sort(intervals.begin(), intervals.end(),
             [](const vector<int>& a, const vector<int>& b) {
                 return a[1] < b[1];
             });

        int kept = 1;
        int prevEnd = intervals[0][1];

        for (int i = 1; i < n; ++i) {
            if (intervals[i][0] >= prevEnd) {
                ++kept;
                prevEnd = intervals[i][1];
            }
        }

        return n - kept;
    }
};
```

### 3. Detailed Dry Run

**Input:** `intervals = {{1, 2}, {2, 3}, {3, 4}, {1, 3}}`

- Sorted by end time: `{{1, 2}, {2, 3}, {1, 3}, {3, 4}}`.
- Init: `kept = 1`, `prevEnd = 2` (`{1, 2}`).
- `i = 1 ({2, 3})`: `2 >= 2` $\rightarrow$ `kept = 2`, `prevEnd = 3`.
- `i = 2 ({1, 3})`: `1 < 3` $\rightarrow$ skipped (discarded).
- `i = 3 ({3, 4})`: `3 >= 3` $\rightarrow$ `kept = 3`, `prevEnd = 4`.
- Returns `4 - 3 = 1`.

**Final Output:** `1`

### 4. Why This Works

By an exchange argument, replacing any first interval in an optimal schedule with the interval having the smallest end time `prevEnd` never creates a conflict with later intervals and can only free up *more* space.

### 5. Important Edge Cases & Follow-Ups

- **All identical intervals (`{{1, 2}, {1, 2}, {1, 2}}`):** `kept = 1`, returning `3 - 1 = 2` removals.
- **Follow-up — Minimum Number of Arrows to Burst Balloons (LC 452):** Identical sort-by-end greedy algorithm, except touching endpoints *do* share an arrow (`start > prevEnd` starts a new arrow instead of `start >= prevEnd`).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \log n)$ | Dominated by sorting $n$ intervals by end time, followed by an $O(n)$ greedy scan. |
| **Space** | $O(\log n)$ auxiliary | `std::sort` stack space. |

> **Interview Pattern:** Earliest-Deadline-First Activity Selection (`sort by end ascending`). Always sort by **end time** (not start time or duration) when maximizing non-overlapping intervals.
