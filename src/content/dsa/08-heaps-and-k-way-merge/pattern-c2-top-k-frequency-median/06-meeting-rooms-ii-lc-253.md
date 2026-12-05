---
title: Meeting Rooms II – LeetCode 253 (Medium)
order: 7
subsection: DSA
---

# Meeting Rooms II – LeetCode 253 (Medium)

* **LeetCode Link:** [LeetCode 253 – Meeting Rooms II](https://leetcode.com/problems/meeting-rooms-ii/) *(Premium / Classic Interval-Heap Problem)*
* **Section & Pattern:** Section C – Heaps / K-Way Merge | Pattern C2 – Min-Heap of Active End Times
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Meta, Microsoft, Google, Apple, Bloomberg, Uber, Airbnb

---

## 1. Problem Statement
Given an array of meeting time `intervals` where `intervals[i] = [start_i, end_i]`, **return the minimum number of conference rooms required** so that no two overlapping meetings share a room.

*(Note: If meeting A ends at `t` (`end_A == t`) and meeting B starts at `t` (`start_B == t`), they do **not** overlap and can reuse the **same** room.)*

### Examples
* **Example 1:** `intervals = [[0, 30], [5, 10], [15, 20]]`
  * `[0, 30]` starts at `0` (Room 1, ends `30`).
  * `[5, 10]` starts at `5 < 30` (needs Room 2, ends `10`).
  * `[15, 20]` starts at `15 >= 10` (reuses Room 2, ends `20`).
  * Output: **`2`**.
* **Example 2:** `intervals = [[7, 10], [2, 4]]` $\rightarrow$ Output: **`1`**.

---

## 2. Key Intuition: Sort by Start Time + Min-Heap of Earliest-Ending Meetings

1. Sort `intervals` in **ascending order of `start` time**.
2. Maintain a **min-heap** (`priority_queue<int, vector<int>, greater<int>>`) storing the **end times** of all currently ongoing meetings (each element in the heap represents an occupied room's release time).
3. For each meeting `[start, end]`:
   * If `!minHeap.empty() && minHeap.top() <= start`, the earliest-finishing meeting has **already ended** by `start`, so we can **reuse that room** (`minHeap.pop();`).
   * Push `end` into `minHeap` (occupying either the freed room or a brand-new room).
4. After processing all meetings, `minHeap.size()` equals the **minimum number of rooms required**!

---

## 3. Detailed Step-by-Step Walkthrough

Consider `intervals = [[0, 30], [5, 10], [15, 20]]`:
* Sorted by start: `[0, 30]`, `[5, 10]`, `[15, 20]`.
* `[0, 30]`: heap empty $\to$ push `30`. Heap: `[30]` (1 room).
* `[5, 10]`: `minHeap.top() (30) > 5` $\to$ push `10`. Heap: `[10, 30]` (2 rooms).
* `[15, 20]`: `minHeap.top() (10) <= 15` $\to$ pop `10` (reuse room!), push `20`. Heap: `[20, 30]` (2 rooms).
* Final room count = `minHeap.size()` = **`2`**.

---

## 4. C++ Solution ($O(N \log N)$ Time, $O(N)$ Space)

```cpp
#include <vector>
#include <queue>
#include <algorithm>
using namespace std;

class Solution {
public:
    int minMeetingRooms(vector<vector<int>>& intervals) {
        if (intervals.empty()) {
            return 0;
        }

        sort(intervals.begin(), intervals.end(),
             [](const vector<int>& a, const vector<int>& b) {
                 return a[0] < b[0];
             });

        // Min-heap of end times of active meetings
        priority_queue<int, vector<int>, greater<int>> endTimes;

        for (const auto& interval : intervals) {
            int start = interval[0];
            int end = interval[1];

            if (!endTimes.empty() && endTimes.top() <= start) {
                endTimes.pop();
            }
            endTimes.push(end);
        }

        return static_cast<int>(endTimes.size());
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N \log N)$ — sorting N intervals takes $O(N \log N)$, and each interval is pushed once and popped at most once from endTimes.

**Space Complexity:** $O(N)$ for endTimes in the worst case where all N meetings overlap simultaneously.

## 6. Common Mistakes to Avoid

- **Using < instead of <= in endTimes.top() <= start:** A meeting ending at 10 and another starting at 10 do not overlap and should share a room
- **Forgetting to sort intervals by start first:** Processing out-of-order start times breaks room-reuse logic.

## 7. Interview Follow-Ups & Q&A

**Q:** How can you solve this with a sweep-line / difference-map approach?

**A:** Record +1 at each start and -1 at each end in a sorted map / event list, then take the maximum prefix sum of active concurrent meetings across timestamps

---

That wraps up **Section C: Heaps / K-Way Merge**! Reply **`next`** to begin the next section!
