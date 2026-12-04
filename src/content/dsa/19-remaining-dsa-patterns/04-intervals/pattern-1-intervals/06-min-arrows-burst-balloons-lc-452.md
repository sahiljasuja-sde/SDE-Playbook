---
title: Minimum Number of Arrows to Burst Balloons – LeetCode 452 (Medium)
order: 7
subsection: DSA
---

# Minimum Number of Arrows to Burst Balloons – LeetCode 452 (Medium)

* **LeetCode Link:** [LeetCode 452 – Minimum Number of Arrows to Burst Balloons](https://leetcode.com/problems/minimum-number-of-arrows-to-burst-balloons/)
* **Section & Pattern:** Pattern 1 – Intervals | Greedy End-Coordinate Shooting
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Google, Meta, Microsoft, Apple, Bloomberg

---

## 1. Problem Statement
There are some spherical balloons taped onto a flat wall that represents the XY-plane. The balloons are represented as a 2D integer array `points` where `points[i] = [x_start, x_end]` denotes a balloon whose **horizontal diameter stretches between `x_start` and `x_end`**. You do not know the exact y-coordinates of the balloons.

Arrows can be shot up **vertically** (in the positive y-direction) from different points along the x-axis. A balloon with `[x_start, x_end]` is **burst by an arrow shot at `x`** if `x_start <= x <= x_end`. There is **no limit** to the number of arrows that can be shot. A shot arrow keeps traveling up infinitely, bursting any balloons in its path.

Given the array `points`, **return the minimum number of arrows that must be shot to burst all balloons**.

### Examples
* **Example 1:** `points = [[10,16],[2,8],[1,6],[7,12]]`
  * Shoot at `x = 6` (bursts `[1,6]` and `[2,8]`) and `x = 11` (bursts `[10,16]` and `[7,12]`) $\rightarrow$ Output: **`2`**.

---

## 2. Key Intuition: Sort by `x_end` and Shoot at `arrowX = balloon[1]`

Sort `points` in ascending order of **`x_end`** (`a[1] < b[1]`):
1. Shoot the first arrow at `arrowX = points[0][1]`, setting `arrows = 1`.
2. For each subsequent balloon `[start, end]`:
   * If `start <= arrowX`: this balloon **also covers `arrowX`** (`start <= arrowX <= end` holds because `end >= arrowX` from sorting by `x_end`), so the **current arrow bursts it too**!
   * Else (`start > arrowX`): `arrowX` is too far left to reach `start`, so we need a **new arrow** at `arrowX = end` (`++arrows;`).

---

## 3. Detailed Step-by-Step Walkthrough

Consider `points = [[10,16],[2,8],[1,6],[7,12]]`:
1. Sort by `x_end`: `[[1,6], [2,8], [7,12], [10,16]]`.
2. Start at `[1,6]`: `arrows = 1`, `arrowX = 6`.
3. `[2,8]`: `2 <= 6` $\to$ burst by same arrow (`arrows = 1`).
4. `[7,12]`: `7 > 6` $\to$ `arrows = 2`, `arrowX = 12`.
5. `[10,16]`: `10 <= 12` $\to$ burst by second arrow (`arrows = 2`).
6. Return **`2`**.

---

## 4. C++ Solution ($O(N \log N)$ Time, $O(\log N)$ Auxiliary Space)

```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
public:
    int findMinArrowShots(vector<vector<int>>& points) {
        if (points.empty()) {
            return 0;
        }

        // Sort ascending by end coordinate (`x_end`)
        sort(points.begin(), points.end(),
             [](const vector<int>& a, const vector<int>& b) {
                 return a[1] < b[1];
             });

        int arrows = 1;
        long long arrowX = points[0][1];

        for (int i = 1; i < static_cast<int>(points.size()); ++i) {
            long long start = points[i][0];
            long long end = points[i][1];

            if (start > arrowX) {
                ++arrows;
                arrowX = end;
            }
        }

        return arrows;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N \log N)$ — sorting N intervals dominates the $O(N)$ scan.

**Space Complexity:** $O(\log N)$ auxiliary stack space for std::sort.

## 6. Common Mistakes to Avoid

Subtracting a[1] - b[1] inside a custom comparator when coordinates can be large (-2^31 to 2^31 - 1): Causes signed integer overflow; always use < (a[1] < b[1]).

## 7. Interview Follow-Ups & Q&A

**Q:** Why is sorting by x_end cleaner here than sorting by x_start?

**A:** Because points[0][1] is guaranteed to be the smallest end coordinate among all unbursted balloons, shooting right at points[0][1] captures the maximum possible set of balloons that share that point while never overshooting points[0][1].
---
