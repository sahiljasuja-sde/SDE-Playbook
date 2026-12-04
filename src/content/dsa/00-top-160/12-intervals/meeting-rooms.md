---
title: Meeting Rooms
order: 138
subsection: "Intervals"
difficulty: Easy
leetcode: https://leetcode.com/problems/meeting-rooms/
tags: [dsa, cpp, faang-160, intervals, sorting]
---

# LeetCode 252 — Meeting Rooms

**LeetCode:** [Meeting Rooms](https://leetcode.com/problems/meeting-rooms/)

## Problem

Given an array of meeting time `intervals` where `intervals[i] = [start_i, end_i]`, determine if a person could **attend all meetings**.

**Example:**
```text
Input:  intervals = {{0, 30}, {5, 10}, {15, 20}}
Output: false
Explanation: Meeting {5, 10} starts before {0, 30} finishes (5 < 30), so one person cannot attend both.
```

---

## Optimal Approach: Start-Time Sorting + Adjacent Overlap Check

### 1. Core Intuition

A single person can attend all meetings if and only if no two meetings overlap in time. Sorting `intervals` ascending by start time places potentially conflicting meetings directly adjacent to one another:
1. Sort `intervals` by `start` (`sort(intervals.begin(), intervals.end())`).
2. Scan `i` from `1` to `n - 1`: if `intervals[i][0] < intervals[i - 1][1]`, meeting `i` begins before meeting `i - 1` ends—return `false` immediately.
3. Return `true`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    bool canAttendMeetings(vector<vector<int>>& intervals) {
        sort(intervals.begin(), intervals.end());

        for (size_t i = 1; i < intervals.size(); ++i) {
            if (intervals[i][0] < intervals[i - 1][1]) {
                return false;
            }
        }

        return true;
    }
};
```

### 3. Detailed Dry Run

**Input:** `intervals = {{7, 10}, {2, 4}}`

- Sorted `intervals = {{2, 4}, {7, 10}}`.
- `i = 1`: `7 < 4` is `false`.
- Loop completes $\rightarrow$ returns `true`.

**Final Output:** `true`

### 4. Why This Works

Because `intervals[0][0] <= intervals[1][0] <= ... <= intervals[n - 1][0]`, if meeting `i` does not overlap with meeting `i - 1` (`intervals[i][0] >= intervals[i - 1][1]`), no later meeting `j > i` can overlap with `i - 1` either.

### 5. Important Edge Cases & Follow-Ups

- **Empty list (`{}`) or single meeting (`{{5, 10}}`):** Loop executes zero times and returns `true`.
- **Back-to-back meetings (`{{0, 10}, {10, 20}}`):** Strict inequality `10 < 10` is `false`, allowing immediate transition between rooms.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \log n)$ | Sorting `intervals` takes $O(n \log n)$, followed by an $O(n)$ adjacent check. |
| **Space** | $O(\log n)$ | Auxiliary recursion stack space used by `std::sort`. |

> **Interview Pattern:** Adjacent Pairwise Conflict Check (`sort` + `curr.start < prev.end`). Direct prerequisite to Meeting Rooms II (LC 253).
