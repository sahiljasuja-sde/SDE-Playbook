---
title: Non-overlapping Intervals
order: 137
subsection: "Intervals"
difficulty: Medium
leetcode: https://leetcode.com/problems/non-overlapping-intervals/
tags: [dsa, cpp, faang-160, intervals, greedy, sorting]
---

# LeetCode 435 — Non-overlapping Intervals

**LeetCode:** [Non-overlapping Intervals](https://leetcode.com/problems/non-overlapping-intervals/)

## Problem

Given an array of intervals `intervals` where `intervals[i] = [start_i, end_i]`, return the **minimum number of intervals you need to remove** to make the rest of the intervals non-overlapping. Note that intervals which only touch at a point (e.g. `[1, 2]` and `[2, 3]`) are **non-overlapping**.

**Example:**
```text
Input:  intervals = {{1, 2}, {2, 3}, {3, 4}, {1, 3}}
Output: 1
Explanation: Removing {1, 3} leaves {1, 2}, {2, 3}, and {3, 4}, which are mutually non-overlapping.
```

---

## Optimal Approach: Earliest-Finish-Time Activity Selection Greedy

### 1. Core Intuition

Minimizing removals is identical to **maximizing the number of kept non-overlapping intervals** (the classic Activity Selection Problem). Always keeping the interval that **finishes earliest** (`smallest end_i`) leaves the maximum possible room on the timeline for future intervals:
1. Sort `intervals` ascending by **end time** (`a[1] < b[1]`).
2. Keep the first interval (`prevEnd = intervals[0][1]`) and initialize `removals = 0`.
3. For each subsequent interval `[start, end]`:
   - If `start < prevEnd`, it overlaps with the previously kept interval—discard it (`++removals`) while keeping `prevEnd` unchanged (because `prevEnd <= end` leaves more room!).
   - Otherwise (`start >= prevEnd`), keep it and update `prevEnd = end`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int eraseOverlapIntervals(vector<vector<int>>& intervals) {
        sort(intervals.begin(), intervals.end(),
             [](const vector<int>& a, const vector<int>& b) {
                 return a[1] < b[1];
             });

        int prevEnd = intervals[0][1];
        int removals = 0;

        for (size_t i = 1; i < intervals.size(); ++i) {
            if (intervals[i][0] < prevEnd) {
                ++removals;
            } else {
                prevEnd = intervals[i][1];
            }
        }

        return removals;
    }
};
```

### 3. Detailed Dry Run

**Input:** `intervals = {{1, 2}, {2, 3}, {3, 4}, {1, 3}}`

- Sorted by `end`: `{{1, 2}, {2, 3}, {1, 3}, {3, 4}}`.
- Init: `prevEnd = 2, removals = 0`.
- `{2, 3}`: `2 < 2` is `false` $\rightarrow$ keep (`prevEnd = 3`).
- `{1, 3}`: `1 < 3` is `true` $\rightarrow$ remove (`removals = 1, prevEnd = 3`).
- `{3, 4}`: `3 < 3` is `false` $\rightarrow$ keep (`prevEnd = 4`).
- Returns `1`.

**Final Output:** `1`

### 4. Why This Works

Sorting by **end time** (not start time!) guarantees that whenever two intervals conflict, the interval with the smaller right endpoint is retained, maximizing capacity for all remaining intervals.

### 5. Important Edge Cases & Follow-Ups

- **Touching endpoints (`{{1, 2}, {2, 3}}`):** Strict inequality `intervals[i][0] < prevEnd` treats `2 == 2` as non-overlapping (`removals = 0`).
- **Follow-up — Minimum Number of Arrows to Burst Balloons (LC 452):** Identical sort-by-end greedy, except touching endpoints *do* burst together (`points[i][0] <= prevEnd` shares an arrow).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \log n)$ | Sorting `intervals` by end time takes $O(n \log n)$, followed by a single $O(n)$ scan. |
| **Space** | $O(\log n)$ | Auxiliary recursion stack space used by `std::sort`. |

> **Interview Pattern:** Activity Selection Greedy (`sort by end ascending`, keep earliest finish). Use **sort-by-end** when *selecting/removing* non-overlapping intervals, and **sort-by-start** when *merging* overlapping intervals.
