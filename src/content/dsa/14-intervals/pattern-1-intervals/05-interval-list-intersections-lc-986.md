---
title: Interval List Intersections – LeetCode 986 (Medium)
order: 6
subsection: DSA
---

# Interval List Intersections – LeetCode 986 (Medium)

* **LeetCode Link:** [LeetCode 986 – Interval List Intersections](https://leetcode.com/problems/interval-list-intersections/)
* **Section & Pattern:** Pattern 1 – Intervals | Two-Pointer Overlap Scan
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Meta, Amazon, Google, Microsoft, Apple, Bloomberg, Uber

---

## 1. Problem Statement
You are given two lists of closed intervals, `firstList` and `secondList`, where `firstList[i] = [start_i, end_i]` and `secondList[j] = [start_j, end_j]`.

Each list of intervals is **pairwise disjoint** and in **sorted order**.

Return the **intersection of these two interval lists** (also sorted and pairwise disjoint).

### Examples
* **Example 1:**
  * `firstList = [[0,2],[5,10],[13,23],[24,25]]`
  * `secondList = [[1,5],[8,12],[15,24],[25,26]]`
  * Output: **`[[1,2],[5,5],[8,10],[15,23],[24,24],[25,25]]`**.

---

## 2. Key Intuition: Two Pointers + Advance the Earlier-Ending Interval

For any two intervals $A = [s_1, e_1]$ and $B = [s_2, e_2]$:
* Candidate overlap window is `[lo, hi] = [max(s_1, s_2), min(e_1, e_2)]`.
* A non-empty intersection exists **if and only if** `lo <= hi`.
* Once we evaluate `[s_1, e_1]` against `[s_2, e_2]`, **whichever interval ends earlier (`e_1 < e_2` vs `e_2 <= e_1`) can never intersect any future interval after the other one**—because the later-ending interval's `end` is larger and the next interval in the earlier-ending list starts after `min(e_1, e_2)`:
  * If `e_1 < e_2`, increment `++i`.
  * Else, increment `++j`.

---

## 3. Detailed Step-by-Step Walkthrough

* `[0, 2]` vs `[1, 5]`: `lo = max(0, 1) = 1`, `hi = min(2, 5) = 2`. `1 <= 2` $\to$ add `[1, 2]`. Since `2 < 5`, `++i` (`[5, 10]`).
* `[5, 10]` vs `[1, 5]`: `lo = max(5, 1) = 5`, `hi = min(10, 5) = 5`. `5 <= 5` $\to$ add `[5, 5]`. Since `5 <= 10`, `++j` (`[8, 12]`).
* `[5, 10]` vs `[8, 12]`: `lo = max(5, 8) = 8`, `hi = min(10, 12) = 10`. `8 <= 10` $\to$ add `[8, 10]`. Since `10 < 12`, `++i` (`[13, 23]`).

---

## 4. C++ Solution ($O(M + N)$ Time, $O(1)$ Auxiliary Space)

```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
public:
    vector<vector<int>> intervalIntersection(vector<vector<int>>& firstList,
                                             vector<vector<int>>& secondList) {
        vector<vector<int>> result;
        int i = 0;
        int j = 0;
        int m = static_cast<int>(firstList.size());
        int n = static_cast<int>(secondList.size());

        while (i < m && j < n) {
            int lo = max(firstList[i][0], secondList[j][0]);
            int hi = min(firstList[i][1], secondList[j][1]);

            if (lo <= hi) {
                result.push_back({lo, hi});
            }

            if (firstList[i][1] < secondList[j][1]) {
                ++i;
            } else {
                ++j;
            }
        }

        return result;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(M + N)$ — each iteration increments either i or j by 1.

**Space Complexity:** $O(1)$ auxiliary working space (excluding result).

## 6. Common Mistakes to Avoid

Advancing both i and j when lo <= hi: Even if they intersect, the one with the larger end might still intersect the next interval in the other list! Only advance the one with the smaller end.

## 7. Interview Follow-Ups & Q&A

**Q:** Why can't we use binary search instead of two pointers?

**A:** If one list is much shorter than the other ($M \ll N$), binary searching each of the $M$ intervals inside secondList takes $O(M \log N)$ time, which can beat $O(M + N)$ when $M$ is tiny.
---
