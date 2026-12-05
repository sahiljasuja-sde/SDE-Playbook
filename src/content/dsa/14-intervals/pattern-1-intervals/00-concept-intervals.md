---
title: Pattern 1: Intervals (Merging, Overlaps & Sweep Line) — Concept Guide
order: 1
subsection: DSA
---

# Pattern 1: Intervals (Merging, Overlaps & Sweep Line) — Concept Guide

* **Section:** Pattern 1 – Intervals
* **Priority:** **P1 – Must Do** (8 High-Yield Questions from Cheat Sheet)
* **Target Companies:** Google, Amazon, Meta, Microsoft, Apple, Bloomberg, Uber, Databricks
* **Key Techniques:** Start-Time Sorting, End-Time Greedy Scheduling, Two-Pointer Intersection, Min-Heap / Sweep Line, `std::map` Dynamic Interval Merging

---

## 1. Core Concept & Intuition

Two closed intervals $A = [s_1, e_1]$ and $B = [s_2, e_2]$ **overlap** if and only if:
$$\max(s_1, s_2) \le \min(e_1, e_2)$$

Almost every interval interview problem reduces to choosing **which endpoint to sort by** (or sweeping chronological events):

1. **Merging Overlaps / Coverage Gaps (`sort` by `start`):**
   * Sort intervals ascending by `start` (`a[0] < b[0]`).
   * Maintain the latest merged interval `merged.back()`. If `curr[0] <= merged.back()[1]`, merge via `merged.back()[1] = max(merged.back()[1], curr[1])`.
2. **Maximum Non-Overlapping / Minimum Removals (`sort` by `end`):**
   * Sort intervals ascending by `end` (`a[1] < b[1]`).
   * Always keep the interval that finishes **earliest**, leaving maximum room for future intervals.
3. **Max Concurrent Overlaps (Sweep Line / Min-Heap):**
   * Either sort by `start` and track active end times in a **min-heap**, or decompose each `[s, e]` into `(s, +1)` and `(e, -1)` events and track the running prefix sum.

---

## 2. Standard C++ Template (Merge Intervals)
```cpp
#include <vector>
#include <algorithm>
using namespace std;

vector<vector<int>> mergeIntervals(vector<vector<int>>& intervals) {
    if (intervals.empty()) return {};
    sort(intervals.begin(), intervals.end()); // Sort ascending by start time

    vector<vector<int>> merged = {intervals[0]};
    for (int i = 1; i < static_cast<int>(intervals.size()); ++i) {
        if (intervals[i][0] <= merged.back()[1]) {
            merged.back()[1] = max(merged.back()[1], intervals[i][1]);
        } else {
            merged.push_back(intervals[i]);
        }
    }
    return merged;
}

```

## 3. Master Problem Checklist (Pattern 1: Intervals)

| # | Problem | LeetCode | Difficulty | Core variation |
| ---: | --- | ---: | --- | --- |
| 1 | Merge Intervals | LC 56 | Medium | Sort by start time; extend merged.back()[1] on overlap |
| 2 | Insert Interval | LC 57 | Medium | 3-phase linear scan: strictly left, overlapping merge, strictly right |
| 3 | Non-overlapping Intervals | LC 435 | Medium | Greedy sort by end time; discard interval with larger end on overlap |
| 4 | Meeting Rooms II | LC 253 | Medium | Min-heap of active end times OR chronological sweep line |
| 5 | Interval List Intersections | LC 986 | Medium | Two pointers on two sorted lists; advance smaller end |
| 6 | Minimum Number of Arrows to Burst Balloons | LC 452 | Medium | Sort by end coordinate; shoot at current minimum end |
| 7 | Employee Free Time | LC 759 | Hard | Flatten all schedules, sort by start time, collect gaps between merged intervals |
| 8 | Data Stream as Disjoint Intervals | LC 352 | Hard | std::map<int, int> storing [start -> end] + upper_bound merge |

## 4. Common Pitfalls & Interview Tips

Touching endpoints ([1, 4] and [4, 5]): In Merge Intervals (LC 56), touching endpoints merge (<=). In Non-overlapping Intervals (LC 435) and Meeting Rooms II (LC 253), [1, 4] and [4, 5] do not overlap (< vs <=). Always check boundary inclusivity!
---
