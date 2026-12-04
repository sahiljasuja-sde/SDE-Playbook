---
title: Interval List Intersections
order: 141
subsection: "Intervals"
difficulty: Medium
leetcode: https://leetcode.com/problems/interval-list-intersections/
tags: [dsa, cpp, faang-160, intervals, two-pointers, arrays]
---

# LeetCode 986 — Interval List Intersections

**LeetCode:** [Interval List Intersections](https://leetcode.com/problems/interval-list-intersections/)

## Problem

You are given two lists of closed intervals, `firstList` and `secondList`, where each list of intervals is **pairwise disjoint** and in **sorted order**. Return the **intersection** of these two interval lists.

**Example:**
```text
Input:  firstList = {{0, 2}, {5, 10}, {13, 23}, {24, 25}},
        secondList = {{1, 5}, {8, 12}, {15, 24}, {25, 26}}
Output: {{1, 2}, {5, 5}, {8, 10}, {15, 23}, {24, 24}, {25, 25}}
Explanation: Two-pointer sweep intersects [max(startA, startB), min(endA, endB)] and advances whichever interval ends first.
```

---

## Optimal Approach: Dual-List Earliest-Endpoint Two-Pointer Sweep

### 1. Core Intuition

Maintain two pointers `i = 0` (in `firstList`) and `j = 0` (in `secondList`):
1. Any overlap between `firstList[i]` and `secondList[j]` spans `[lo, hi]` where:
   $$\text{lo} = \max(\text{firstList}[i][0],\; \text{secondList}[j][0]), \quad \text{hi} = \min(\text{firstList}[i][1],\; \text{secondList}[j][1])$$
2. If `lo <= hi`, record `{lo, hi}` in `intersections` (note that `lo == hi` captures single-point touching intersections like `{5, 5}`).
3. **Pointer advancement rule:** Advance whichever interval has the **smaller right endpoint** (`if (firstList[i][1] < secondList[j][1]) ++i; else ++j;`), because the interval ending earlier cannot intersect any future interval in the other sorted disjoint list!

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    vector<vector<int>> intervalIntersection(vector<vector<int>>& firstList,
                                             vector<vector<int>>& secondList) {
        vector<vector<int>> intersections;
        size_t i = 0;
        size_t j = 0;

        while (i < firstList.size() && j < secondList.size()) {
            int lo = max(firstList[i][0], secondList[j][0]);
            int hi = min(firstList[i][1], secondList[j][1]);

            if (lo <= hi) {
                intersections.push_back({lo, hi});
            }

            if (firstList[i][1] < secondList[j][1]) {
                ++i;
            } else {
                ++j;
            }
        }

        return intersections;
    }
};
```

### 3. Detailed Dry Run

**Input:** `firstList = {{0, 2}, {5, 10}}`, `secondList = {{1, 5}, {8, 12}}`

- `i = 0 ({0, 2}), j = 0 ({1, 5})`: `lo = 1, hi = 2` (`1 <= 2` $\rightarrow$ `{1, 2}`). `2 < 5` $\rightarrow$ `++i`.
- `i = 1 ({5, 10}), j = 0 ({1, 5})`: `lo = 5, hi = 5` (`5 <= 5` $\rightarrow$ `{5, 5}`). `10 < 5` false $\rightarrow$ `++j`.
- `i = 1 ({5, 10}), j = 1 ({8, 12})`: `lo = 8, hi = 10` (`8 <= 10` $\rightarrow$ `{8, 10}`). `10 < 12` $\rightarrow$ `++i` (loop ends).

**Final Output:** `{{1, 2}, {5, 5}, {8, 10}}`

### 4. Why This Works

Because each list is pairwise disjoint and sorted, if `firstList[i][1] <= secondList[j][1]`, every interval `secondList[k]` with `k > j` starts strictly after `secondList[j][1] >= firstList[i][1]`, proving `firstList[i]` can never intersect any later interval in `secondList`.

### 5. Important Edge Cases & Follow-Ups

- **One or both lists empty:** `while` loop skips immediately and returns `{}`.
- **Single-point contact (`{1, 5}` and `{5, 8}`):** `lo = 5, hi = 5` satisfies `lo <= hi`, producing `{5, 5}`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(M + N)$ | Each iteration advances either `i` or `j` by 1 until one list is exhausted. |
| **Space** | $O(1)$ | Constant auxiliary pointer state (excluding output vector `intersections`). |

> **Interview Pattern:** Two-Pointer Dual-List Intersection (`lo = max(s1, s2), hi = min(e1, e2); advance smaller end`). Runs in linear $O(M + N)$ time without extra data structures.
