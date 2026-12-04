---
title: Detect Squares
order: 150
subsection: "Math & Geometry"
difficulty: Medium
leetcode: https://leetcode.com/problems/detect-squares/
tags: [dsa, cpp, faang-160, math, geometry, hash-map, design]
---

# LeetCode 2013 — Detect Squares

**LeetCode:** [Detect Squares](https://leetcode.com/problems/detect-squares/)

## Problem

You are given a stream of points on the X-Y plane. Design an algorithm that:
- **Adds** new points from the stream into a data structure (duplicate points are allowed and should be treated as different points).
- Given a query point, **counts** the number of ways to choose three points from the data structure such that the three points and the query point form an **axis-aligned square** with **positive area**.

Implement `DetectSquares` with `void add(vector<int> point)` and `int count(vector<int> point)`.

**Example:**
```text
Input:  add({3, 10}), add({11, 2}), add({3, 2}), count({11, 10}), count({14, 8}), add({11, 2}), count({11, 10})
Output: 1, 0, 2
Explanation: Any point (px, py) with |px - qx| == |py - qy| > 0 fixes the diagonal with (qx, qy), uniquely determining corners (qx, py) and (px, qy).
```

---

## Optimal Approach: Diagonal-Anchor Coordinate Frequency Hash Map

### 1. Core Intuition

An axis-aligned square with positive area is completely determined by **two diagonally opposite corners** `(qx, qy)` and `(px, py)`:
1. Pack each 2D coordinate `(x, y)` into a 64-bit integer key `pack(x, y) = (uint64_t(x) << 32) | uint32_t(y)` in `unordered_map<uint64_t, int> pointCounts`.
2. In `count({qx, qy})`, iterate over every distinct stored point `(px, py)` with frequency `diagFreq`:
   - Check if `(px, py)` forms a valid non-zero diagonal with `(qx, qy)`:
     $$\text{dx} = \vert{}px - qx\vert{}, \quad \text{dy} = \vert{}py - qy\vert{}, \quad \text{dx} > 0 \;\land\; \text{dx} == \text{dy}$$
   - If so, the remaining two corners of the square **must** be `(qx, py)` and `(px, qy)`! Look up their frequencies in $O(1)$ and add `diagFreq * getFreq(qx, py) * getFreq(px, qy)` to `totalSquares`.

### 2. Optimal C++ Solution

```cpp
#include <cstdint>
#include <cstdlib>
#include <unordered_map>
#include <vector>
using namespace std;

class DetectSquares {
    unordered_map<uint64_t, int> pointCounts;

    static uint64_t pack(int x, int y) {
        return (static_cast<uint64_t>(static_cast<uint32_t>(x)) << 32) |
               static_cast<uint32_t>(y);
    }

    int getFreq(int x, int y) const {
        auto it = pointCounts.find(pack(x, y));
        return (it == pointCounts.end()) ? 0 : it->second;
    }

public:
    DetectSquares() = default;

    void add(vector<int> point) {
        ++pointCounts[pack(point[0], point[1])];
    }

    int count(vector<int> point) const {
        int qx = point[0];
        int qy = point[1];
        int totalSquares = 0;

        for (const auto& [key, diagFreq] : pointCounts) {
            int px = static_cast<int>(key >> 32);
            int py = static_cast<int>(static_cast<uint32_t>(key));

            int dx = abs(px - qx);
            int dy = abs(py - qy);
            if (dx > 0 && dx == dy) {
                totalSquares += diagFreq * getFreq(qx, py) * getFreq(px, qy);
            }
        }

        return totalSquares;
    }
};
```

### 3. Detailed Dry Run

**Input:** `add({3, 10})`, `add({11, 2})`, `add({3, 2})`, `add({11, 2})`, `count({11, 10})`

- `pointCounts = {(3,10): 1, (11,2): 2, (3,2): 1}`.
- Query `qx = 11, qy = 10`:
  - `(3, 10)`: `dx = 8, dy = 0` (`dx != dy`) $\rightarrow$ skipped.
  - `(11, 2)`: `dx = 0, dy = 8` (`dx == 0`) $\rightarrow$ skipped.
  - `(3, 2)`: `dx = 8, dy = 8 > 0` $\rightarrow$ valid diagonal!
    - `diagFreq = 1`, `getFreq(11, 2) = 2`, `getFreq(3, 10) = 1`.
    - `totalSquares += 1 * 2 * 1 = 2`.

**Final Output:** `2`

### 4. Why This Works

Fixing the opposite diagonal corner `(px, py)` turns a 3-point search into a single $O(U)$ scan over unique points with two $O(1)$ hash lookups, while deduplicating identical points into `pointCounts` avoids redundant work when duplicate points are inserted.

### 5. Important Edge Cases & Follow-Ups

- **Zero-area degenerate square (`(px, py) == (qx, qy)`):** Explicitly excluded by `dx > 0`.
- **Duplicate points at any of the 3 corners:** Multiplying `diagFreq * getFreq(qx, py) * getFreq(px, qy)` counts all distinct index combinations accurately.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(1)$ `add`, $O(U)$ `count` | `add` is one hash increment; `count` scans $U$ unique points ($U \le N$) with two $O(1)$ lookups each. |
| **Space** | $O(U)$ | Hash map stores one 64-bit packed key per unique coordinate. |

> **Interview Pattern:** Diagonal-Corner Reduction (`|px - qx| == |py - qy| > 0` $\implies$ lookup `(qx, py)` and `(px, qy)`). Always search for the diagonal corner rather than adjacent edges in axis-aligned rectangle/square queries.
