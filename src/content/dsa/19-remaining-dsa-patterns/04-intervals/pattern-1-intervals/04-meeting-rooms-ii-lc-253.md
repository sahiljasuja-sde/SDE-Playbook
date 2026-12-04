---
title: Meeting Rooms II – LeetCode 253 (Medium)
order: 5
subsection: DSA
---

# Meeting Rooms II – LeetCode 253 (Medium)

* **LeetCode Link:** [LeetCode 253 – Meeting Rooms II](https://leetcode.com/problems/meeting-rooms-ii/) *(Premium)*
* **Section & Pattern:** Pattern 1 – Intervals | Min-Heap of End Times / Chronological Sweep Line
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Meta, Microsoft, Google, Apple, Bloomberg, Uber, Airbnb

---

## 1. Problem Statement
Given an array of meeting time `intervals` where `intervals[i] = [start_i, end_i]`, **return the minimum number of conference rooms required** so that all meetings can take place without conflict.

*(Note: A meeting ending at `t` and another starting at `t` can share the same room.)*

### Examples
* **Example 1:** `intervals = [[0, 30], [5, 10], [15, 20]]` $\rightarrow$ Output: **`2`**.
* **Example 2:** `intervals = [[7, 10], [2, 4]]` $\rightarrow$ Output: **`1`**.

---

## 2. Key Intuition: Chronological Sweep Line (Two Sorted Arrays) vs. Min-Heap

Both approaches run in **$O(N \log N)$**:
1. **Min-Heap of Active End Times:** Sort intervals by `start`. Keep a min-heap of active `end` times. When `minHeap.top() <= currStart`, pop the finished room and reuse it; push `currEnd`. Final `minHeap.size()` is the answer.
2. **Chronological Sweep Line (Even Faster in Practice — No Heap Overhead):**
   * Extract all `start` times into `starts` and sort ascending.
   * Extract all `end` times into `ends` and sort ascending.
   * Sweep `s` from `0` to `n - 1` with `endPtr = 0`:
     * If `starts[s] < ends[endPtr]`: a new meeting starts before the earliest ongoing meeting finishes $\to$ allocate a new room (`++rooms`).
     * Else (`starts[s] >= ends[endPtr]`): an existing meeting has ended by `starts[s]`, freeing its room for this meeting $\to$ advance `++endPtr` (net room count stays unchanged).

---

## 3. Detailed Step-by-Step Walkthrough

Consider `intervals = [[0, 30], [5, 10], [15, 20]]`:
* `starts = [0, 5, 15]`, `ends = [10, 20, 30]`, `rooms = 0, endPtr = 0`.
* `s = 0` (`start = 0`): `0 < ends[0] (10)` $\to$ `rooms = 1`.
* `s = 1` (`start = 5`): `5 < ends[0] (10)` $\to$ `rooms = 2`.
* `s = 2` (`start = 15`): `15 >= ends[0] (10)` $\to$ reuse freed room (`endPtr` becomes `1`, `rooms` stays `2`).
* Final `rooms` = **`2`**.

---

## 4. C++ Solution ($O(N \log N)$ Time, $O(N)$ Space)

```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
public:
    int minMeetingRooms(vector<vector<int>>& intervals) {
        int n = static_cast<int>(intervals.size());
        if (n == 0) {
            return 0;
        }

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

## 5. Complexity Analysis

**Time Complexity:** $O(N \log N)$ — sorting starts and ends each takes $O(N \log N)$, followed by a single $O(N)$ linear sweep.

**Space Complexity:** $O(N)$ for starts and ends.

## 6. Common Mistakes to Avoid

Using <= instead of < in starts[i] < ends[endPtr]: If a meeting ends at 10 and another starts at 10, no extra room is needed (10 < 10 is false, so ++endPtr reuses the room).

## 7. Interview Follow-Ups & Q&A

**Q:** When would you prefer the Min-Heap solution over the two-array Sweep Line?

**A:** When the interviewer asks you to assign actual room IDs (0 .. rooms - 1) to each meeting—storing {endTime, roomId} in a min-heap gives you the exact freed roomId immediately!
---

Reply **`next`** for **Batch 2** (completing **Pattern 1: Intervals** with **#5 Interval List Intersections (LC 986)**, **#6 Minimum Number of Arrows to Burst Balloons (LC 452)**, **#7 Employee Free Time (LC 759)**, and **#8 Data Stream as Disjoint Intervals (LC 352)**)!
