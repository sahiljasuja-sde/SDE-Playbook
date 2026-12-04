---
title: Non-overlapping Intervals – LeetCode 435 (Medium)
order: 4
subsection: DSA
---

# Non-overlapping Intervals – LeetCode 435 (Medium)

* **LeetCode Link:** [LeetCode 435 – Non-overlapping Intervals](https://leetcode.com/problems/non-overlapping-intervals/)
* **Section & Pattern:** Pattern 1 – Intervals | Greedy End-Time Scheduling
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Meta, Google, Microsoft, Apple, Bloomberg, Salesforce

---

## 1. Problem Statement
Given an array of intervals `intervals` where `intervals[i] = [start_i, end_i]`, **return the minimum number of intervals you need to remove** to make the rest of the intervals **non-overlapping**.

*(Note: Intervals which only touch at a point are **non-overlapping**. For example, `[1, 2]` and `[2, 3]` are non-overlapping.)*

### Examples
* **Example 1:** `intervals = [[1,2],[2,3],[3,4],[1,3]]` $\rightarrow$ Remove `[1,3]` $\rightarrow$ Output: **`1`**.
* **Example 2:** `intervals = [[1,2],[1,2],[1,2]]` $\rightarrow$ Remove `2` of them $\rightarrow$ Output: **`2`**.
* **Example 3:** `intervals = [[1,2],[2,3]]` $\rightarrow$ Output: **`0`**.

---

## 2. Key Intuition: Classic Activity Selection — Sort by Earliest End Time

Minimizing removals is equivalent to **maximizing the number of mutually non-overlapping intervals kept** (`removals = N - maxKept`):
1. Sort `intervals` in ascending order of **end time** (`a[1] < b[1]`).
2. Keep the first interval (`prevEnd = intervals[0][1]`, `removed = 0`).
3. For each subsequent interval `[start, end]`:
   * If `start < prevEnd`: **overlap!** Since intervals are sorted by end time, `end >= prevEnd`, so keeping the earlier-ending interval (`prevEnd`) leaves strictly **more room** for remaining intervals. Discard the current interval (`++removed;`).
   * Else (`start >= prevEnd`): **no overlap!** Keep this interval and update `prevEnd = end;`.

---

## 3. Detailed Step-by-Step Walkthrough

Consider `intervals = [[1,2],[2,3],[3,4],[1,3]]`:
1. Sort by end time: `[[1,2], [2,3], [1,3], [3,4]]`.
2. Keep `[1,2]` $\to$ `prevEnd = 2, removed = 0`.
3. `[2,3]`: `2 >= 2` (valid) $\to$ keep, `prevEnd = 3`.
4. `[1,3]`: `1 < 3` (overlaps `[2,3]`) $\to$ `removed = 1`, `prevEnd` stays `3`.
5. `[3,4]`: `3 >= 3` (valid) $\to$ keep, `prevEnd = 4`.
6. Total removed = **`1`**.

---

## 4. C++ Solution ($O(N \log N)$ Time, $O(\log N)$ Auxiliary Space)

```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
public:
    int eraseOverlapIntervals(vector<vector<int>>& intervals) {
        if (intervals.empty()) {
            return 0;
        }

        // Greedy: sort ascending by end time to maximize room for future intervals
        sort(intervals.begin(), intervals.end(),
             [](const vector<int>& a, const vector<int>& b) {
                 return a[1] < b[1];
             });

        int removed = 0;
        int prevEnd = intervals[0][1];

        for (int i = 1; i < static_cast<int>(intervals.size()); ++i) {
            if (intervals[i][0] < prevEnd) {
                // Overlap detected: drop the current interval (which ends >= prevEnd)
                ++removed;
            } else {
                prevEnd = intervals[i][1];
            }
        }

        return removed;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N \log N)$ — sorting N intervals takes $O(N \log N)$, followed by one $O(N)$ greedy scan.

**Space Complexity:** $O(\log N)$ auxiliary stack space used by std::sort.

## 6. Common Mistakes to Avoid

- **Sorting by start time instead of end time:** Fails on [[1, 100], [2, 3], [4, 5]] unless you explicitly replace prevEnd = min(prevEnd, currEnd) on overlap. Sorting by end time makes the greedy choice completely direct
- **Using <= in intervals[i][0] <= prevEnd:** Touching intervals like [1, 2] and [2, 3] are explicitly non-overlapping.

## 7. Interview Follow-Ups & Q&A

**Q:** How is this problem related to LeetCode 452 (Minimum Number of Arrows to Burst Balloons)?

**A:** In LC 435, you count how many intervals to remove so none overlap (touching endpoints allowed); in LC 452, you count the maximum number of mutually disjoint intervals (where touching endpoints do share an arrow), which equals the minimum arrows required!

---
