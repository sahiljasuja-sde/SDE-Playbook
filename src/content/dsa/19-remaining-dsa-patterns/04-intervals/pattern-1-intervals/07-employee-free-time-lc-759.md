---
title: Employee Free Time – LeetCode 759 (Hard)
order: 8
subsection: DSA
---

# Employee Free Time – LeetCode 759 (Hard)

* **LeetCode Link:** [LeetCode 759 – Employee Free Time](https://leetcode.com/problems/employee-free-time/) *(Premium)*
* **Section & Pattern:** Pattern 1 – Intervals | Flatten, Sort, Merge Busy Intervals & Extract Gaps
* **Difficulty:** Hard
* **Priority:** **P2 – Important**
* **Companies:** Amazon, Google, Meta, Microsoft, Apple, Bloomberg, Uber

---

## 1. Problem Statement
We are given a list `schedule` of employees, which represents a **finite list of non-overlapping intervals** for each employee (`schedule[i]` is a sorted list of busy `[start, end]` intervals for employee `i`).

Return the list of **finite intervals** representing **common, positive-length free time for all employees**, also in **sorted order** (exclude zero-length gaps where `gapStart == gapEnd`).

### Examples
* **Example 1:** `schedule = [[[1,2],[5,6]],[[1,3]],[[4,10]]]`
  * Busy intervals: `[1,2], [5,6], [1,3], [4,10]`.
  * Merged busy intervals: `[1,3]` and `[4,10]`.
  * Gap between `[1,3]` and `[4,10]` is **`[3, 4]`** $\rightarrow$ Output: **`[[3, 4]]`**.

---

## 2. Key Intuition: Merge All Busy Intervals, Then Collect Gaps Between Them

A timestamp is **common free time for all employees** if and only if **no employee is busy** at that moment:
1. Flatten all intervals across all employees into a single list `allBusy`.
2. Sort `allBusy` ascending by `start` time.
3. Merge overlapping/touching busy intervals (`currStart <= mergedEnd` $\to$ `mergedEnd = max(mergedEnd, currEnd)`).
4. Whenever `currStart > mergedEnd` (a positive-length gap exists!), record `[mergedEnd, currStart]` into `freeTime`, then start the next merged busy interval `[currStart, currEnd]`.

---

## 3. Detailed Step-by-Step Walkthrough

Consider `schedule = [[[1,2],[5,6]],[[1,3]],[[4,10]]]`:
1. Flattened & sorted by start: `[1,2], [1,3], [4,10], [5,6]`.
2. Start active busy interval: `[1, 2]`.
3. `[1, 3]`: `1 <= 2` $\to$ merge to `[1, 3]`.
4. `[4, 10]`: `4 > 3` $\to$ gap `[3, 4]` recorded! Active busy interval becomes `[4, 10]`.
5. `[5, 6]`: `5 <= 10` $\to$ merge to `[4, 10]`.
6. Return **`[[3, 4]]`**.

---

## 4. C++ Solution ($O(N \log N)$ Time, $O(N)$ Space)

```cpp
#include <vector>
#include <algorithm>
using namespace std;

// Standard Interval definition used in LeetCode 759
class Interval {
public:
    int start;
    int end;
    Interval() : start(0), end(0) {}
    Interval(int _start, int _end) : start(_start), end(_end) {}
};

class Solution {
public:
    vector<Interval> employeeFreeTime(vector<vector<Interval>>& schedule) {
        vector<Interval> busy;
        for (const auto& empSchedule : schedule) {
            for (const auto& iv : empSchedule) {
                busy.push_back(iv);
            }
        }

        if (busy.size() <= 1) {
            return {};
        }

        sort(busy.begin(), busy.end(),
             [](const Interval& a, const Interval& b) {
                 if (a.start != b.start) return a.start < b.start;
                 return a.end < b.end;
             });

        vector<Interval> freeTime;
        int curStart = busy[0].start;
        int curEnd = busy[0].end;

        for (size_t i = 1; i < busy.size(); ++i) {
            if (busy[i].start <= curEnd) {
                curEnd = max(curEnd, busy[i].end);
            } else {
                if (curEnd < busy[i].start) {
                    freeTime.emplace_back(curEnd, busy[i].start);
                }
                curStart = busy[i].start;
                curEnd = busy[i].end;
            }
        }

        return freeTime;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N \log N)$ where $N$ is the total number of intervals across all employees — sorting N intervals dominates the $O(N)$ merge/gap scan.

**Space Complexity:** $O(N)$ for busy.

## 6. Common Mistakes to Avoid

Emitting [curEnd, busy[i].start] when curEnd == busy[i].start: Zero-length intervals are not valid positive-length free time.

## 7. Interview Follow-Ups & Q&A

**Q:** How can you also solve this using a min-heap of size K (K = number of employees)?

**A:** Push (schedule[emp][0].start, emp, 0) for each employee into a min-heap, track anchorEnd, and advance along each employee's own sorted list in $O(N \log K)$ time—saving memory when $K \ll N$.
---
