---
title: Rotting Oranges
order: 91
subsection: "Graphs"
difficulty: Medium
leetcode: https://leetcode.com/problems/rotting-oranges/
tags: [dsa, cpp, faang-160, graphs, bfs, matrix]
---

# LeetCode 994 — Rotting Oranges

**LeetCode:** [Rotting Oranges](https://leetcode.com/problems/rotting-oranges/)

## Problem

You are given an `m x n` grid where each cell can have one of three values:
- `0`: empty cell,
- `1`: fresh orange,
- `2`: rotten orange.

Every minute, any fresh orange that is **4-directionally adjacent** to a rotten orange becomes rotten. Return the **minimum number of minutes** that must elapse until no cell has a fresh orange. If this is impossible, return `-1`.

**Example:**
```text
Input:  grid = {{2, 1, 1},
                {1, 1, 0},
                {0, 1, 1}}
Output: 4
Explanation: Multi-source level-by-level BFS spreads rot minute by minute until fresh == 0.
```

---

## Optimal Approach: Multi-Source Level-Batched BFS + Fresh Counter

### 1. Core Intuition

Track both the multi-source rot wavefront and the exact remaining count of fresh oranges:
1. Scan `grid`: enqueue all initial rotten oranges (`2`) into `q`, and count total fresh oranges (`1`) in `int fresh = 0`.
2. If `fresh == 0`, return `0` immediately (already zero fresh oranges!).
3. Run level-snapshotted BFS while `!q.empty() && fresh > 0`:
   - Increment `++minutes` at the start of each wave.
   - Process all `sz = q.size()` rotten oranges in the current wave: for each 4-directional neighbor with `grid[nr][nc] == 1`, mutate `grid[nr][nc] = 2`, decrement `--fresh`, and push `(nr, nc)`.
4. Return `fresh == 0 ? minutes : -1`.

### 2. Optimal C++ Solution

```cpp
#include <array>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

class Solution {
public:
    int orangesRotting(vector<vector<int>>& grid) {
        int rows = static_cast<int>(grid.size());
        int cols = static_cast<int>(grid[0].size());
        queue<pair<int, int>> q;
        int fresh = 0;

        for (int r = 0; r < rows; ++r) {
            for (int c = 0; c < cols; ++c) {
                if (grid[r][c] == 2) {
                    q.emplace(r, c);
                } else if (grid[r][c] == 1) {
                    ++fresh;
                }
            }
        }

        if (fresh == 0) return 0;

        constexpr array<pair<int, int>, 4> kDirs = {{{1, 0}, {-1, 0}, {0, 1}, {0, -1}}};
        int minutes = 0;

        while (!q.empty() && fresh > 0) {
            ++minutes;
            int levelSize = static_cast<int>(q.size());

            for (int i = 0; i < levelSize; ++i) {
                auto [r, c] = q.front();
                q.pop();

                for (auto [dr, dc] : kDirs) {
                    int nr = r + dr;
                    int nc = c + dc;
                    if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] == 1) {
                        grid[nr][nc] = 2;
                        --fresh;
                        q.emplace(nr, nc);
                    }
                }
            }
        }

        return fresh == 0 ? minutes : -1;
    }
};
```

### 3. Detailed Dry Run

**Input:** `grid` from example (`3 x 3`)

- Init: `q = {(0, 0)}`, `fresh = 6`, `minutes = 0`.
- Minute 1: `(0, 0)` rots `(0, 1)` and `(1, 0)` (`fresh = 4`).
- Minute 2: rots `(0, 2)` and `(1, 1)` (`fresh = 2`).
- Minute 3: rots `(2, 1)` (`fresh = 1`).
- Minute 4: rots `(2, 2)` (`fresh = 0`).
- Loop exits (`fresh == 0`) $\rightarrow$ returns `4`.

**Final Output:** `4`

### 4. Why This Works

Conditioning the `while` loop on `!q.empty() && fresh > 0` stops the clock on the exact minute the last fresh orange rots, avoiding an off-by-one extra tick when the final wavefront has no fresh neighbors left to infect.

### 5. Important Edge Cases & Follow-Ups

- **Grid with zero fresh oranges (`grid = {{0, 2}}` or `{{0}}`):** Early `if (fresh == 0) return 0;` handles both cleanly.
- **Isolated fresh orange (`grid = {{2, 1, 1}, {0, 1, 1}, {1, 0, 1}}`):** `q` empties with `fresh == 1 > 0`, returning `-1`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(M \cdot N)$ | Initial scan plus at most one queue push/pop per grid cell. |
| **Space** | $O(M \cdot N)$ | Queue holds at most $M \cdot N$ coordinates. |

> **Interview Pattern:** Multi-Source Level-Batched BFS + Target Counter (`while (!q.empty() && fresh > 0)`). Halting as soon as `fresh == 0` prevents off-by-one minute increments.
