---
title: Minimum Area Rectangle
order: 36
subsection: Hash Maps and Sets
difficulty: Medium
leetcode: https://leetcode.com/problems/minimum-area-rectangle/
tags: [dsa, cpp, hashing, hash-set, geometry]
---

# LeetCode 939 — Minimum Area Rectangle

**LeetCode:** [Minimum Area Rectangle](https://leetcode.com/problems/minimum-area-rectangle/)

## Problem

You are given an array of `points` in the X-Y plane where `points[i] = {x_i, y_i}`. Return the **minimum area** of a rectangle formed from these points with sides **parallel to the X and Y axes**. If there is not any such rectangle, return `0`.

**Example:**
```text
Input:  points = {{1, 1}, {1, 3}, {3, 1}, {3, 3}, {2, 2}}
Output: 4
Explanation: Points (1,1), (1,3), (3,1), (3,3) form a 2 x 2 rectangle of area 4.
```

---

## Optimal Approach: Diagonal Pair Enumeration + 64-Bit Point Hash Set

### 1. Core Intuition

Checking all 4-point combinations takes $O(n^4)$ time. Instead, notice that **any axis-aligned rectangle is uniquely determined by two opposite diagonal corners** `(x1, y1)` and `(x2, y2)` with `x1 != x2` and `y1 != y2`:
- Once `(x1, y1)` and `(x2, y2)` are fixed, the other two corners are forced to be `(x1, y2)` and `(x2, y1)`.
- Pack each 2D coordinate `(x, y)` into a single 64-bit integer `(static_cast<long long>(x) << 32) | static_cast<unsigned int>(y)` inside `unordered_set<long long> pointSet`.
- Loop over all pairs `(i, j)` (`i < j`), skip collinear pairs (`x1 == x2 || y1 == y2`), and query `(x1, y2)` and `(x2, y1)` in $O(1)$ average time!

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <climits>
#include <cstdlib>
#include <unordered_set>
#include <vector>
using namespace std;

class Solution {
    static long long encode(int x, int y) {
        return (static_cast<long long>(x) << 32) | static_cast<unsigned int>(y);
    }

public:
    int minAreaRect(vector<vector<int>>& points) {
        int n = static_cast<int>(points.size());
        unordered_set<long long> pointSet;
        pointSet.reserve(n);

        for (const auto& p : points) {
            pointSet.insert(encode(p[0], p[1]));
        }

        int minArea = INT_MAX;

        for (int i = 0; i < n; ++i) {
            int x1 = points[i][0], y1 = points[i][1];
            for (int j = i + 1; j < n; ++j) {
                int x2 = points[j][0], y2 = points[j][1];

                // Opposite diagonal corners must differ in both X and Y
                if (x1 == x2 || y1 == y2) continue;

                int area = abs(x1 - x2) * abs(y1 - y2);
                if (area >= minArea) continue;  // Prune larger rectangles early

                if (pointSet.count(encode(x1, y2)) && pointSet.count(encode(x2, y1))) {
                    minArea = area;
                }
            }
        }

        return minArea == INT_MAX ? 0 : minArea;
    }
};
```

### 3. Detailed Dry Run

**Input:** `points = {{1, 1}, {1, 3}, {3, 1}, {3, 3}, {2, 2}}`

- Pair `(1, 1)` and `(1, 3)`: `x1 == x2` $\rightarrow$ skipped.
- Pair `(1, 1)` and `(3, 3)`: `x1 != x2 && y1 != y2`, `area = 2 * 2 = 4`.
  - Check `(1, 3)` (found) and `(3, 1)` (found) $\rightarrow$ `minArea = 4`.
- Pair `(1, 3)` and `(3, 1)`: `area = 4 >= minArea` $\rightarrow$ pruned before hash lookup!
- Pairs involving `(2, 2)`: missing complementary corners $\rightarrow$ no smaller rectangle.

**Final Output:** `4`

### 4. Why This Works

Fixing two opposite diagonal vertices reduces a 4-vertex search from $O(n^4)$ to $O(n^2)$ pairs, and pruning `area >= minArea` before probing the hash set skips unnecessary hash lookups.

### 5. Important Edge Cases

- **No valid rectangle (`n < 4` or collinear points):** `minArea` remains `INT_MAX` and returns `0`.
- **Negative coordinates (if generalized beyond `[0, 40000]`):** Casting `y` to `unsigned int` before bitwise OR prevents sign-extension corruption of the upper 32 bits.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n^2)$ | Iterates over $\binom{n}{2}$ pairs with $O(1)$ average 64-bit hash lookups. |
| **Space** | $O(n)$ | Stores `n` packed 64-bit coordinates in `pointSet`. |

> **Interview Pattern:** Diagonal Corner Decomposition + 64-Bit Coordinate Packing. Pack `(int x, int y)` into `(int64_t(x) << 32) | uint32_t(y)` to avoid custom pair-hash boilerplate in C++.
