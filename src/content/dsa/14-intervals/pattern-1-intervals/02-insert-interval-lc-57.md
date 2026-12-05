---
title: Insert Interval – LeetCode 57 (Medium)
order: 3
subsection: DSA
---

# Insert Interval – LeetCode 57 (Medium)

* **LeetCode Link:** [LeetCode 57 – Insert Interval](https://leetcode.com/problems/insert-interval/)
* **Section & Pattern:** Pattern 1 – Intervals | Three-Phase Linear Scan
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Google, Amazon, Meta, Microsoft, Apple, Bloomberg, LinkedIn

---

## 1. Problem Statement
You are given an array of **non-overlapping** `intervals` sorted in ascending order by `start_i`, and an interval `newInterval = [start, end]`.

Insert `newInterval` into `intervals` such that `intervals` is still **sorted in ascending order by `start_i`** and still has **no overlapping intervals** (merge overlapping intervals if necessary).

Return `intervals` after the insertion.

### Examples
* **Example 1:** `intervals = [[1,3],[6,9]], newInterval = [2,5]` $\rightarrow$ Output: **`[[1,5],[6,9]]`**.
* **Example 2:** `intervals = [[1,2],[3,5],[6,7],[8,10],[12,16]], newInterval = [4,8]`
  * Overlaps `[3,5]`, `[6,7]`, `[8,10]` $\to$ merged into `[3,10]`.
  * Output: **`[[1,2],[3,10],[12,16]]`**.

---

## 2. Key Intuition: Partition Input into Three Disjoint Regions in $O(N)$

Because `intervals` is **already sorted and non-overlapping**, we do **not** need to re-sort ($O(N)$ instead of $O(N \log N)$):
1. **Phase 1 — Strictly Left (`intervals[i][1] < newInterval[0]`):** Intervals ending strictly before `newInterval` starts cannot overlap; push them directly to `ans`.
2. **Phase 2 — Overlapping (`intervals[i][0] <= newInterval[1]`):** Every interval starting on or before `newInterval[1]` (after Phase 1) overlaps with `newInterval`! Expand `newInterval`:
   * `newInterval[0] = min(newInterval[0], intervals[i][0]);`
   * `newInterval[1] = max(newInterval[1], intervals[i][1]);`
   Once the loop ends, push the merged `newInterval` into `ans`.
3. **Phase 3 — Strictly Right (`i < n`):** All remaining intervals start strictly after `newInterval[1]`; push them directly to `ans`.

---

## 3. Detailed Step-by-Step Walkthrough

Consider `intervals = [[1,2],[3,5],[6,7],[8,10],[12,16]], newInterval = [4,8]`:
* **Phase 1:** `[1,2]` has `2 < 4` $\to$ `ans = [[1,2]]`. (`i = 1`).
* **Phase 2:**
  * `i = 1` (`[3,5]`): `3 <= 8` $\to$ `newInterval = [min(4,3), max(8,5)] = [3,8]`.
  * `i = 2` (`[6,7]`): `6 <= 8` $\to$ `newInterval = [3, max(8,7)] = [3,8]`.
  * `i = 3` (`[8,10]`): `8 <= 8` $\to$ `newInterval = [3, max(8,10)] = [3,10]`.
  * `i = 4` (`[12,16]`): `12 > 10` $\to$ exit Phase 2; push `[3,10]` $\implies$ `ans = [[1,2], [3,10]]`.
* **Phase 3:** Push `[12,16]` $\implies$ **`[[1,2],[3,10],[12,16]]`**.

---

## 4. C++ Solution ($O(N)$ Time, $O(N)$ Space)

```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
public:
    vector<vector<int>> insert(vector<vector<int>>& intervals, vector<int>& newInterval) {
        int n = static_cast<int>(intervals.size());
        vector<vector<int>> result;
        result.reserve(n + 1);

        int i = 0;

        // 1. Add all intervals ending strictly before `newInterval` starts
        while (i < n && intervals[i][1] < newInterval[0]) {
            result.push_back(intervals[i]);
            ++i;
        }

        // 2. Merge all intervals overlapping with `newInterval`
        while (i < n && intervals[i][0] <= newInterval[1]) {
            newInterval[0] = min(newInterval[0], intervals[i][0]);
            newInterval[1] = max(newInterval[1], intervals[i][1]);
            ++i;
        }
        result.push_back(newInterval);

        // 3. Add all remaining intervals starting strictly after `newInterval` ends
        while (i < n) {
            result.push_back(intervals[i]);
            ++i;
        }

        return result;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N)$ — single linear pass across intervals without sorting.

**Space Complexity:** $O(N)$ for result ($O(1)$ auxiliary space excluding output).

## 6. Common Mistakes to Avoid

- **Using <= in Phase 1 (intervals[i][1] <= newInterval[0]):** [1, 2] and [2, 5] touch at 2 and must be merged into [1, 5], not left separate.

## 7. Interview Follow-Ups & Q&A

**Q:** Can binary search improve the time complexity?

**A:**
- **Binary search (std:** :lower_bound / upper_bound) finds the merge slice [L, R) in $O(\log N)$ comparisons, though constructing and returning the new vector still takes $O(N)$ time

---
