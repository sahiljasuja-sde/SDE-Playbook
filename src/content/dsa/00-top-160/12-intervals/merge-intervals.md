---
title: Merge Intervals
order: 136
subsection: "Intervals"
difficulty: Medium
leetcode: https://leetcode.com/problems/merge-intervals/
tags: [dsa, cpp, faang-160, intervals, sorting, arrays]
---

# LeetCode 56 — Merge Intervals

**LeetCode:** [Merge Intervals](https://leetcode.com/problems/merge-intervals/)

## Problem

Given an array of `intervals` where `intervals[i] = [start_i, end_i]`, merge all overlapping intervals, and return an array of the **non-overlapping intervals** that cover all the intervals in the input.

**Example:**
```text
Input:  intervals = {{1, 3}, {2, 6}, {8, 10}, {15, 18}}
Output: {{1, 6}, {8, 10}, {15, 18}}
Explanation: Intervals {1, 3} and {2, 6} overlap and merge into {1, 6}.
```

---

## Optimal Approach: Start-Time Sorting + Tail-Extension Greedy Sweep

### 1. Core Intuition

Sorting `intervals` ascending by `start` ensures that any intervals eligible to merge appear **contiguously**:
1. Sort `intervals` in ascending order of start time (`sort(intervals.begin(), intervals.end())`).
2. Seed `merged = {intervals[0]}`.
3. For each subsequent interval `curr` in `intervals[1 .. n - 1]`:
   - Compare `curr[0]` against the active tail interval's end `merged.back()[1]`:
   - If `curr[0] <= merged.back()[1]`, they overlap—extend the active tail endpoint: `merged.back()[1] = max(merged.back()[1], curr[1])`.
   - Otherwise, `curr` starts strictly after `merged.back()` finishes—append `merged.push_back(curr)` as the new active interval.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    vector<vector<int>> merge(vector<vector<int>>& intervals) {
        sort(intervals.begin(), intervals.end());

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

**Input:** `intervals = {{1, 4}, {2, 3}, {4, 5}}`

- Already sorted by start: `{{1, 4}, {2, 3}, {4, 5}}`.
- Init: `merged = {{1, 4}}`.
- `i = 1 ({2, 3})`: `2 <= 4` $\rightarrow$ `merged.back()[1] = max(4, 3) = 4` (`{{1, 4}}`).
- `i = 2 ({4, 5})`: `4 <= 4` $\rightarrow$ `merged.back()[1] = max(4, 5) = 5` (`{{1, 5}}`).

**Final Output:** `{{1, 5}}`

### 4. Why This Works

Taking `max(merged.back()[1], intervals[i][1])` properly preserves the outer right boundary when an earlier interval completely encloses a shorter subsequent interval (such as `{1, 4}` enclosing `{2, 3}`).

### 5. Important Edge Cases & Follow-Ups

- **Completely nested interval (`{{1, 10}, {2, 3}, {4, 5}}`):** `max(10, 3)` and `max(10, 5)` keep `merged.back()[1] == 10`.
- **Unsorted input with identical starts (`{{1, 4}, {1, 2}}`):** Lexicographical `std::sort` orders `{1, 2}` before `{1, 4}`, and `max(2, 4)` merges them cleanly into `{{1, 4}}`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \log n)$ | Dominated by sorting `intervals`; the merge sweep takes $O(n)$. |
| **Space** | $O(\log n)$ | Auxiliary recursion stack space used by `std::sort` (excluding output `merged`). |

> **Interview Pattern:** Sort-by-Start + `merged.back()[1] = max(merged.back()[1], curr[1])`. Always use `max` when updating the tail end—never assume `curr[1] >= merged.back()[1]`.
