---
title: Merge Intervals – LeetCode 56 (Medium)
order: 2
subsection: DSA
---

# Merge Intervals – LeetCode 56 (Medium)

* **LeetCode Link:** [LeetCode 56 – Merge Intervals](https://leetcode.com/problems/merge-intervals/)
* **Section & Pattern:** Pattern 1 – Intervals | Start-Time Sort & Overlap Merge
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Meta, Google, Microsoft, Apple, Bloomberg, Uber, Databricks

---

## 1. Problem Statement
Given an array of `intervals` where `intervals[i] = [start_i, end_i]`, **merge all overlapping intervals**, and return an array of the **non-overlapping intervals** that cover all the intervals in the input.

### Examples
* **Example 1:** `intervals = [[1,3],[2,6],[8,10],[15,18]]`
  * `[1,3]` and `[2,6]` overlap $\to$ merged into `[1,6]`.
  * Output: **`[[1,6],[8,10],[15,18]]`**.
* **Example 2:** `intervals = [[1,4],[4,5]]`
  * Touching at `4` is considered overlapping $\to$ Output: **`[[1,5]]`**.

---

## 2. Key Intuition: Sort by Start Time So Overlaps Become Contiguous

Once `intervals` is sorted in ascending order of `start_i`, any interval that overlaps with `merged.back() = [prevStart, prevEnd]` must satisfy `currStart <= prevEnd` (since `prevStart <= currStart` is already guaranteed by sorting):
1. Sort `intervals` ascending by `start` (`intervals[i][0]`).
2. Seed `merged = {intervals[0]}`.
3. For each subsequent `curr` in `intervals[1 .. n - 1]`:
   * If `curr[0] <= merged.back()[1]`: overlap! Extend `merged.back()[1] = max(merged.back()[1], curr[1])`.
   * Else: disjoint! Append `merged.push_back(curr)`.

---

## 3. Detailed Step-by-Step Walkthrough

Consider `intervals = [[1,3],[8,10],[2,6],[15,18]]`:
1. Sort by start: `[[1,3], [2,6], [8,10], [15,18]]`.
2. `merged = [[1,3]]`.
3. `curr = [2,6]`: `2 <= 3` $\to$ `merged.back()[1] = max(3, 6) = 6` $\implies$ `[[1,6]]`.
4. `curr = [8,10]`: `8 > 6` $\to$ push `[8,10]` $\implies$ `[[1,6], [8,10]]`.
5. `curr = [15,18]`: `15 > 10` $\to$ push `[15,18]` $\implies$ **`[[1,6], [8,10], [15,18]]`**.

---

## 4. C++ Solution ($O(N \log N)$ Time, $O(\log N)$ Auxiliary Space)

```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
public:
    vector<vector<int>> merge(vector<vector<int>>& intervals) {
        if (intervals.empty()) {
            return {};
        }

        sort(intervals.begin(), intervals.end(),
             [](const vector<int>& a, const vector<int>& b) {
                 return a[0] < b[0];
             });

        vector<vector<int>> merged;
        merged.reserve(intervals.size());
        merged.push_back(intervals[0]);

        for (int i = 1; i < static_cast<int>(intervals.size()); ++i) {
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

## 5. Complexity Analysis

**Time Complexity:** $O(N \log N)$ — dominated by sorting N intervals; the linear merge pass takes $O(N)$.

**Space Complexity:** $O(\log N)$ auxiliary stack space for std::sort (plus $O(N)$ for the output vector merged).

## 6. Common Mistakes to Avoid

- **Assigning merged.back()[1] = curr[1] instead of max(merged.back()[1], curr[1]):** Fails when curr is completely nested inside merged.back() (e.g., [1, 10] followed by [2, 5]).

## 7. Interview Follow-Ups & Q&A

**Q:** How do you handle intervals arriving dynamically as a stream rather than all upfront?

**A:**
- **Store disjoint intervals in a balanced BST (std:** :map<int, int>) keyed by start and merge neighbors with upper_bound (see LeetCode 352 – Data Stream as Disjoint Intervals)

---
