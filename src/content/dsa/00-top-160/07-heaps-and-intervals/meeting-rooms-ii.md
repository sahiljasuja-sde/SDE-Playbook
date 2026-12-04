---
title: Meeting Rooms II
order: 76
subsection: "Heaps & Intervals"
difficulty: Medium
leetcode: https://leetcode.com/problems/meeting-rooms-ii/
tags: [dsa, cpp, faang-160, intervals, heap, sorting, sweep-line]
---

# LeetCode 253 — Meeting Rooms II

**LeetCode:** [Meeting Rooms II](https://leetcode.com/problems/meeting-rooms-ii/)

## Problem

Given an array of meeting time intervals `intervals` where `intervals[i] = [start_i, end_i]`, return the **minimum number of conference rooms required** so that all meetings can take place without conflict.

**Example:**
```text
Input:  intervals = {{0, 30}, {5, 10}, {15, 20}}
Output: 2
Explanation: Room 1 hosts {0, 30}; Room 2 hosts {5, 10} and then reuses the same room for {15, 20}.
```

---

## Optimal Approach: Start-Time Sort + Active-Room End-Time Min-Heap

### 1. Core Intuition

Process meetings in chronological **start-time** order, and assign each incoming meeting to whichever currently occupied room finishes **earliest**:
1. Sort `intervals` by `start` ascending (`a[0] < b[0]`).
2. Maintain a **Min-Heap** `endTimes` storing the end times of all currently active rooms (`endTimes.top()` is the room that frees up soonest).
3. For each meeting `[start, end]`:
   - If `!endTimes.empty() && endTimes.top() <= start`, that earliest room has already finished—evict it (`endTimes.pop()`) and reuse the room!
   - Push the current meeting's `end` into `endTimes`.
4. Because `endTimes.size()` only ever shrinks when a room is reused and grows when a new room is allocated, `endTimes.size()` at the end equals the exact peak number of concurrent rooms needed.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <functional>
#include <queue>
#include <vector>
using namespace std;

class Solution {
public:
    int minMeetingRooms(vector<vector<int>>& intervals) {
        if (intervals.empty()) return 0;

        sort(intervals.begin(), intervals.end(),
             [](const vector<int>& a, const vector<int>& b) {
                 return a[0] < b[0];
             });

        priority_queue<int, vector<int>, greater<int>> endTimes;

        for (const auto& meeting : intervals) {
            if (!endTimes.empty() && endTimes.top() <= meeting[0]) {
                endTimes.pop();
            }
            endTimes.push(meeting[1]);
        }

        return static_cast<int>(endTimes.size());
    }
};
```

### 3. Detailed Dry Run

**Input:** `intervals = {{0, 30}, {5, 10}, {15, 20}}`

- Sorted by start: `{{0, 30}, {5, 10}, {15, 20}}`.
- `{0, 30}`: heap empty $\rightarrow$ `endTimes = [30]` (1 room).
- `{5, 10}`: `endTimes.top() (30) > 5` $\rightarrow$ `endTimes = [10, 30]` (2 rooms).
- `{15, 20}`: `endTimes.top() (10) <= 15` $\rightarrow$ pops `10`, pushes `20` $\rightarrow$ `endTimes = [20, 30]` (still 2 rooms).
- Returns `endTimes.size() = 2`.

**Final Output:** `2`

### 4. Why This Works

Testing only `endTimes.top() <= meeting[0]` is sufficient because if the earliest-finishing room is still busy at `meeting[0]`, **every** active room is still busy, forcing a new room allocation.

### 5. Important Edge Cases & Follow-Ups

- **Back-to-back meetings (`{{7, 10}, {2, 4}, {4, 7}}`):** Sorted `{{2, 4}, {4, 7}, {7, 10}}`; `<=` allows a meeting starting at `4` to reuse the room ending at `4`, returning `1`.
- **Follow-up — Chronological Two-Pointer Sweep alternative:** Separate `starts` and `ends` into two sorted arrays of length $n$; advance `sPtr` and increment `++rooms` if `starts[sPtr] < ends[ePtr]`, else increment `++ePtr` (`O(n log n)` time, `O(n)` space without heap overhead).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \log n)$ | $O(n \log n)$ sort followed by $n$ heap push/pop operations of cost $O(\log n)$. |
| **Space** | $O(n)$ | Min-heap holds at most $n$ end times when all meetings overlap simultaneously. |

> **Interview Pattern:** Chronological Start-Sort + Earliest-End Min-Heap (`if (minHeap.top() <= start) minHeap.pop(); minHeap.push(end);`). Directly extends to actual room-ID assignment by storing `{endTime, roomId}` pairs in the heap.
