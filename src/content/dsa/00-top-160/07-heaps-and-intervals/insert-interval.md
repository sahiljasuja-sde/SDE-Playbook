---
title: Insert Interval
order: 74
subsection: "Heaps & Intervals"
difficulty: Medium
leetcode: https://leetcode.com/problems/insert-interval/
tags: [dsa, cpp, faang-160, intervals, arrays]
---

# LeetCode 57 — Insert Interval

**LeetCode:** [Insert Interval](https://leetcode.com/problems/insert-interval/)

## Problem

You are given an array of **non-overlapping** `intervals` sorted in ascending order by `start_i`, and a `newInterval = [start, end]`. Insert `newInterval` into `intervals` such that `intervals` remains sorted and non-overlapping (merging overlapping intervals if necessary).

**Example:**
```text
Input:  intervals = {{1, 2}, {3, 5}, {6, 7}, {8, 10}, {12, 16}}, newInterval = {4, 8}
Output: {{1, 2}, {3, 10}, {12, 16}}
Explanation: {4, 8} overlaps with {3, 5}, {6, 7}, and {8, 10}, uniting them into {3, 10}.
```

---

## Optimal Approach: Three-Phase Linear Sweep ($O(n)$ Time)

### 1. Core Intuition

Because `intervals` is **already sorted and pairwise disjoint**, we do not need $O(n \log n)$ sorting—partition the scan into three sequential linear phases around `newInterval`:
1. **Strictly before (`intervals[i][1] < newInterval[0]`):** Append `intervals[i]` directly to `res`.
2. **Overlapping (`intervals[i][0] <= newInterval[1]`):** Expand `newInterval` to absorb `intervals[i]`:
   - `newInterval[0] = min(newInterval[0], intervals[i][0])`
   - `newInterval[1] = max(newInterval[1], intervals[i][1])`
   After the loop finishes, push the unified `newInterval` into `res`.
3. **Strictly after (`i < n`):** Append all remaining intervals unchanged.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    vector<vector<int>> insert(vector<vector<int>>& intervals, vector<int>& newInterval) {
        int n = static_cast<int>(intervals.size());
        vector<vector<int>> res;
        res.reserve(n + 1);

        int i = 0;

        // Phase 1: All intervals ending strictly before newInterval starts
        while (i < n && intervals[i][1] < newInterval[0]) {
            res.push_back(intervals[i]);
            ++i;
        }

        // Phase 2: Merge all intervals overlapping with newInterval
        while (i < n && intervals[i][0] <= newInterval[1]) {
            newInterval[0] = min(newInterval[0], intervals[i][0]);
            newInterval[1] = max(newInterval[1], intervals[i][1]);
            ++i;
        }
        res.push_back(newInterval);

        // Phase 3: All remaining intervals starting strictly after newInterval ends
        while (i < n) {
            res.push_back(intervals[i]);
            ++i;
        }

        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `intervals = {{1, 2}, {3, 5}, {6, 7}, {8, 10}, {12, 16}}`, `newInterval = {4, 8}`

- **Phase 1:** `{1, 2}` has `2 < 4` $\rightarrow$ `res = {{1, 2}}`, `i = 1`. `{3, 5}` has `5 >= 4` (stops).
- **Phase 2:**
  - `i = 1 ({3, 5})`: `3 <= 8` $\rightarrow$ `newInterval = {3, 8}`.
  - `i = 2 ({6, 7})`: `6 <= 8` $\rightarrow$ `newInterval = {3, 8}`.
  - `i = 3 ({8, 10})`: `8 <= 8` $\rightarrow$ `newInterval = {3, 10}`.
  - `i = 4 ({12, 16})`: `12 > 10` (stops) $\rightarrow$ pushes `{3, 10}` (`res = {{1, 2}, {3, 10}}`).
- **Phase 3:** Pushes `{12, 16}` $\rightarrow$ `res = {{1, 2}, {3, 10}, {12, 16}}`.

**Final Output:** `{{1, 2}, {3, 10}, {12, 16}}`

### 4. Why This Works

Any interval that neither ends before `newInterval[0]` nor starts after `newInterval[1]` mathematically satisfies `intervals[i][1] >= newInterval[0] && intervals[i][0] <= newInterval[1]`, which is the exact necessary and sufficient condition for two closed intervals to overlap.

### 5. Important Edge Cases & Follow-Ups

- **Empty `intervals` (`{}`):** Phases 1 and 3 skip cleanly and Phase 2 returns `{newInterval}`.
- **Insert at very beginning (`newInterval = {0, 0}`) or very end (`newInterval = {20, 25}`):** Handled without index bounds errors.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Index `i` advances monotonically from `0` to `n` across all three `while` loops. |
| **Space** | $O(1)$ auxiliary | Excluding the output array `res`. |

> **Interview Pattern:** Three-Phase Partition Sweep (`end < newStart` $\rightarrow$ `start <= newEnd` $\rightarrow$ remainder). Exploits pre-sorted disjointness to beat $O(n \log n)$ sorting.
