---
title: Merge Intervals
order: 73
subsection: "Heaps & Intervals"
difficulty: Medium
leetcode: https://leetcode.com/problems/merge-intervals/
tags: [dsa, cpp, faang-160, intervals, sorting, arrays]
---

# LeetCode 56 — Merge Intervals

**LeetCode:** [Merge Intervals](https://leetcode.com/problems/merge-intervals/)

## Problem

Given an array of `intervals` where `intervals[i] = [start_i, end_i]`, merge all **overlapping intervals**, and return an array of the non-overlapping intervals that cover all the intervals in the input.

**Example:**
```text
Input:  intervals = {{1, 3}, {2, 6}, {8, 10}, {15, 18}}
Output: {{1, 6}, {8, 10}, {15, 18}}
Explanation: {1, 3} and {2, 6} overlap (2 <= 3) and merge into {1, 6}.
```

---

## Optimal Approach: Start-Time Sort + Single-Pass Back-End Absorption

### 1. Core Intuition

Sorting intervals by **start time** places every potentially overlapping interval immediately adjacent to the active merged interval:
1. Sort `intervals` in ascending order of `start` (`a[0] < b[0]`).
2. Seed `vector<vector<int>> merged = {intervals[0]}`.
3. For each subsequent `curr` in `intervals`:
   - If `curr[0] <= merged.back()[1]`, they overlap—extend the active interval's end to `max(merged.back()[1], curr[1])`.
   - Otherwise, `curr` is disjoint—append `curr` to `merged`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    vector<vector<int>> merge(vector<vector<int>>& intervals) {
        sort(intervals.begin(), intervals.end(),
             [](const vector<int>& a, const vector<int>& b) {
                 return a[0] < b[0];
             });

        vector<vector<int>> merged;
        merged.reserve(intervals.size());
        merged.push_back(intervals[0]);

        for (size_t i = 1; i < intervals.size(); ++i) {
            if (intervals[i][0] <= merged.back()[1]) {
                merged.back()[1] = max(merged.back()[1], intervals[i][1]);
            } else {
                merged.push_back(intervals[i]);
            }
        }

        return merged;
    }
};
```

### 3. Detailed Dry Run

**Input:** `intervals = {{1, 4}, {0, 4}}`

- After sorting by `start`: `{{0, 4}, {1, 4}}`.
- `merged = {{0, 4}}`.
- `i = 1` (`{1, 4}`): `1 <= 4` $\rightarrow$ `merged.back()[1] = max(4, 4) = 4`.
- Returns `{{0, 4}}`.

**Final Output:** `{{0, 4}}`

### 4. Why This Works

Using `max(merged.back()[1], intervals[i][1])` properly handles intervals that are **completely contained** inside an earlier wide interval (e.g., `{1, 10}` followed by `{2, 5}`).

### 5. Important Edge Cases & Follow-Ups

- **Touching endpoints (`{{1, 4}, {4, 5}}`):** `4 <= 4` treats touching endpoints as overlapping and merges them into `{{1, 5}}`.
- **Completely nested interval (`{{1, 10}, {3, 4}}`):** `max(10, 4)` preserves `10` rather than shrinking the interval end.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \log n)$ | Dominated by sorting $n$ intervals, followed by an $O(n)$ merge pass. |
| **Space** | $O(\log n)$ auxiliary | `std::sort` recursion stack (excluding the output vector). |

> **Interview Pattern:** Start-Time Sort + `max(back[1], curr[1])` Absorption. Never assign `back[1] = curr[1]` directly without `max()`, or nested sub-intervals will truncate the active span.
