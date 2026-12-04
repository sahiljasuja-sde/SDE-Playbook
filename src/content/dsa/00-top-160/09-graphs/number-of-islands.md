---
title: Number of Islands
order: 87
subsection: "Graphs"
difficulty: Medium
leetcode: https://leetcode.com/problems/number-of-islands/
tags: [dsa, cpp, faang-160, graphs, dfs, bfs, matrix]
---

# LeetCode 200 — Number of Islands

**LeetCode:** [Number of Islands](https://leetcode.com/problems/number-of-islands/)

## Problem

Given an `m x n` 2D binary grid `grid` which represents a map of `'1'`s (land) and `'0'`s (water), return the **number of islands**. An island is surrounded by water and is formed by connecting adjacent lands horizontally or vertically. You may assume all four edges of the grid are surrounded by water.

**Example:**
```text
Input:  grid = {{'1','1','0','0','0'},
                {'1','1','0','0','0'},
                {'0','0','1','0','0'},
                {'0','0','0','1','1'}}
Output: 3
Explanation: Each connected component of '1's is sunk in-place to '0' upon first discovery.
```

---

## Optimal Approach: In-Place Sink DFS Connected Components

### 1. Core Intuition

Counting islands is equivalent to counting **4-directionally connected components** of `'1'` cells:
1. Scan every cell `(r, c)` in the `m x n` grid.
2. Whenever `grid[r][c] == '1'`, increment `++islands` and launch `sinkIsland(grid, r, c)` to flood-fill the entire connected land mass from `'1'` to `'0'` so none of its cells are counted again.
3. Return `islands`.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
    void sinkIsland(vector<vector<char>>& grid, int r, int c) {
        int rows = static_cast<int>(grid.size());
        int cols = static_cast<int>(grid[0].size());

        if (r < 0 || r >= rows || c < 0 || c >= cols || grid[r][c] != '1') {
            return;
        }

        grid[r][c] = '0';

        sinkIsland(grid, r + 1, c);
        sinkIsland(grid, r - 1, c);
        sinkIsland(grid, r, c + 1);
        sinkIsland(grid, r, c - 1);
    }

public:
    int numIslands(vector<vector<char>>& grid) {
        if (grid.empty() || grid[0].empty()) return 0;

        int rows = static_cast<int>(grid.size());
        int cols = static_cast<int>(grid[0].size());
        int islands = 0;

        for (int r = 0; r < rows; ++r) {
            for (int c = 0; c < cols; ++c) {
                if (grid[r][c] == '1') {
                    ++islands;
                    sinkIsland(grid, r, c);
                }
            }
        }

        return islands;
    }
};
```

### 3. Detailed Dry Run

**Input:** `grid` from example (`4 x 5`)

- `(0, 0) == '1'`: `islands = 1`, `sinkIsland(0, 0)` zeros `(0,0), (0,1), (1,0), (1,1)`.
- `(2, 2) == '1'`: `islands = 2`, `sinkIsland(2, 2)` zeros `(2,2)`.
- `(3, 3) == '1'`: `islands = 3`, `sinkIsland(3, 3)` zeros `(3,3), (3,4)`.
- Remaining cells are all `'0'`.

**Final Output:** `3`

### 4. Why This Works

Overwriting visited `'1'` cells to `'0'` acts as an $O(1)$-space `visited` array, ensuring every grid cell triggers at most one DFS call and four neighbor checks.

### 5. Important Edge Cases & Follow-Ups

- **All water (`'0'`s) or single full-grid island (`'1'`s):** Returns `0` and `1` respectively.
- **Follow-up — Input grid is read-only or very large (`1000 x 1000`):** Use iterative BFS with a `queue<pair<int, int>>` (marking cells visited *upon enqueue* to prevent duplicate queue entries) and a separate `visited` bitset/grid if mutation is disallowed.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(M \cdot N)$ | Each cell is visited once by the outer loop and at most once by `sinkIsland`. |
| **Space** | $O(M \cdot N)$ | Worst-case recursion stack depth when a single snake-like island fills the entire grid. |

> **Interview Pattern:** In-Place Flood-Fill Connected Components (`grid[r][c] = '0'`). Mention iterative BFS when asked about stack-overflow risk on large grids.
