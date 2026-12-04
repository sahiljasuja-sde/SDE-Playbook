---
title: Insert Interval
order: 135
subsection: "Intervals"
difficulty: Medium
leetcode: https://leetcode.com/problems/insert-interval/
tags: [dsa, cpp, faang-160, intervals, arrays]
---

# LeetCode 57 — Insert Interval

**LeetCode:** [Insert Interval](https://leetcode.com/problems/insert-interval/)

## Problem

You are given an array of **non-overlapping** intervals `intervals` where `intervals[i] = [start_i, end_i]` represent the start and the end of the $i$-th interval and `intervals` is sorted in ascending order by `start_i`. You are also given an interval `newInterval = [start, end]`. Insert `newInterval` into `intervals` such that `intervals` is still sorted in ascending order by `start_i` and still does **not** have any overlapping intervals (merge overlapping intervals if necessary). Return `intervals` after the insertion.

**Example:**
```text
Input:  intervals = {{1, 3}, {6, 9}}, newInterval = {2, 5}
Output: {{1, 5}, {6, 9}}
Explanation: {2, 5} overlaps with {1, 3}, merging into {1, 5}.
```

---

## Optimal Approach: Three-Phase Linear Partition Sweep

### 1. Core Intuition

Because `intervals` is already sorted and disjoint, `newInterval` splits `intervals` into three contiguous regions in a single linear pass:
1. **Strictly before `newInterval` (`intervals[i][1] < newInterval[0]`):** No overlap possible—append directly to `result`.
2. **Overlapping with `newInterval` (`intervals[i][0] <= newInterval[1]`):** Absorb each overlapping interval into `newInterval` by expanding `newInterval[0] = min(newInterval[0], intervals[i][0])` and `newInterval[1] = max(newInterval[1], intervals[i][1])`. Once the loop exits, push the merged `newInterval`.
3. **Strictly after `newInterval` (`intervals[i][0] > newInterval[1]`):** Append all remaining intervals unchanged.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    vector<vector<int>> insert(vector<vector<int>>& intervals, vector<int>& newInterval) {
        int n = static_cast<int>(intervals.size());
        vector<vector<int>> result;
        result.reserve(n + 1);

        int i = 0;

        // Phase 1: Intervals ending strictly before newInterval starts
        while (i < n && intervals[i][1] < newInterval[0]) {
            result.push_back(intervals[i]);
            ++i;
        }

        // Phase 2: Merge all intervals overlapping with newInterval
        while (i < n && intervals[i][0] <= newInterval[1]) {
            newInterval[0] = min(newInterval[0], intervals[i][0]);
            newInterval[1] = max(newInterval[1], intervals[i][1]);
            ++i;
        }
        result.push_back(newInterval);

        // Phase 3: Intervals starting strictly after newInterval ends
        while (i < n) {
            result.push_back(intervals[i]);
            ++i;
        }

        return result;
    }
};
```

### 3. Detailed Dry Run

**Input:** `intervals = {{1, 2}, {3, 5}, {6, 7}, {8, 10}, {12, 16}}`, `newInterval = {4, 8}`

- **Phase 1:** `{1, 2}` has `2 < 4` $\rightarrow$ `result = {{1, 2}}`, `i = 1`.
- **Phase 2 (`intervals[i][0] <= 8`):**
  - `{3, 5}` (`3 <= 8`): `newInterval = {min(4, 3), max(8, 5)} = {3, 8}`.
  - `{6, 7}` (`6 <= 8`): `newInterval = {min(3, 6), max(8, 7)} = {3, 8}`.
  - `{8, 10}` (`8 <= 8`): `newInterval = {min(3, 8), max(8, 10)} = {3, 10}`.
  - `{12, 16}` (`12 > 10`): loop stops $\rightarrow$ `result.push_back({3, 10})`.
- **Phase 3:** pushes `{12, 16}`.

**Final Output:** `{{1, 2}, {3, 10}, {12, 16}}`

### 4. Why This Works

Since `intervals` is sorted by start time, every interval that fails `intervals[i][1] < newInterval[0]` satisfies `intervals[i][1] >= newInterval[0]`, so checking `intervals[i][0] <= newInterval[1]` is necessary and sufficient for interval intersection.

### 5. Important Edge Cases & Follow-Ups

- **Empty `intervals` (`{}`):** Phases 1 and 3 skip, Phase 2 pushes `newInterval`, returning `{newInterval}`.
- **Touching endpoints (`intervals = {{1, 3}, {6, 9}}, newInterval = {3, 6}`):** Non-strict `<=` merges `{1, 3}`, `{3, 6}`, and `{6, 9}` into `{{1, 9}}`.
- **Follow-up — Repeated online `insert` calls:** Maintain intervals inside a balanced BST (`std::map<int, int>`) for $O(\log n + k)$ amortized updates per insertion (LC 352 Data Stream as Disjoint Intervals).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear index sweep across `intervals` without re-sorting. |
| **Space** | $O(1)$ | Constant auxiliary memory beyond the output vector `result`. |

> **Interview Pattern:** Three-Phase Sorted Interval Partition (`before -> merge overlap -> after`). Never sort `intervals` when the input is already guaranteed sorted.
