---
title: Meeting Rooms II
order: 139
subsection: "Intervals"
difficulty: Medium
leetcode: https://leetcode.com/problems/meeting-rooms-ii/
tags: [dsa, cpp, faang-160, intervals, two-pointers, heap, sorting]
---

# LeetCode 253 — Meeting Rooms II

**LeetCode:** [Meeting Rooms II](https://leetcode.com/problems/meeting-rooms-ii/)

## Problem

Given an array of meeting time intervals `intervals` where `intervals[i] = [start_i, end_i]`, return the **minimum number of conference rooms required**.

**Example:**
```text
Input:  intervals = {{0, 30}, {5, 10}, {15, 20}}
Output: 2
Explanation: Room 1 hosts {0, 30}; Room 2 hosts {5, 10} and then reuses the room for {15, 20}.
```

---

## Optimal Approach: Chronological Start/End Two-Pointer Sweep

### 1. Core Intuition

The minimum number of rooms needed equals the **maximum number of meetings overlapping simultaneously** at any instant on the timeline:
1. Separate all `start` times and `end` times into two vectors `starts` and `ends`, and sort both ascending independently.
2. Sweep through `starts` in chronological order while maintaining `endPtr = 0` (pointing to the earliest meeting currently still in progress) and `rooms = 0`:
   - If `starts[i] < ends[endPtr]`, no ongoing meeting has ended yet—allocate a new room (`++rooms`).
   - Else (`starts[i] >= ends[endPtr]`), the meeting finishing at `ends[endPtr]` frees its room for `starts[i]`—advance `++endPtr` without increasing `rooms`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int minMeetingRooms(vector<vector<int>>& intervals) {
        int n = static_cast<int>(intervals.size());
        vector<int> starts(n);
        vector<int> ends(n);

        for (int i = 0; i < n; ++i) {
            starts[i] = intervals[i][0];
            ends[i] = intervals[i][1];
        }

        sort(starts.begin(), starts.end());
        sort(ends.begin(), ends.end());

        int rooms = 0;
        int endPtr = 0;

        for (int i = 0; i < n; ++i) {
            if (starts[i] < ends[endPtr]) {
                ++rooms;
            } else {
                ++endPtr;
            }
        }

        return rooms;
    }
};
```

### 3. Detailed Dry Run

**Input:** `intervals = {{0, 30}, {5, 10}, {15, 20}}`

- `starts = {0, 5, 15}`, `ends = {10, 20, 30}`.
- `i = 0 (start = 0)`: `0 < ends[0] (10)` $\rightarrow$ `rooms = 1`.
- `i = 1 (start = 5)`: `5 < ends[0] (10)` $\rightarrow$ `rooms = 2`.
- `i = 2 (start = 15)`: `15 < ends[0] (10)` is `false` $\rightarrow$ `endPtr = 1` (reuses room freed at `10`; `rooms` stays `2`).
- Returns `2`.

**Final Output:** `2`

### 4. Why This Works

`rooms` acts as a monotonic high-water mark: it only increments when a meeting starts strictly before the earliest active meeting ends, and stays flat whenever a finished meeting transfers its room directly to a newly starting meeting.

### 5. Important Edge Cases & Follow-Ups

- **Back-to-back meetings (`{{1, 5}, {5, 10}}`):** `5 < 5` is `false`, advancing `endPtr` and reusing the single room (`rooms = 1`).
- **Follow-up — Assign specific room IDs or track busiest room (Meeting Rooms III, LC 2402):** Use a Min-Heap `priority_queue<int, vector<int>, greater<int>>` of end times (plus a second Min-Heap of available room indices) instead of decoupled arrays.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \log n)$ | Sorting `starts` and `ends` takes $O(n \log n)$ with flat cache-friendly array access. |
| **Space** | $O(n)$ | Stores two contiguous integer vectors `starts` and `ends` of length $n$. |

> **Interview Pattern:** Decoupled Start/End Sweep (`if (starts[i] < ends[endPtr]) ++rooms; else ++endPtr;`). Faster in practice than `priority_queue` due to contiguous cache locality and zero heap sift overhead.
