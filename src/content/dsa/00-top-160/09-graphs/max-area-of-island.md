---
title: Max Area of Island
order: 88
subsection: "Graphs"
difficulty: Medium
leetcode: https://leetcode.com/problems/max-area-of-island/
tags: [dsa, cpp, faang-160, graphs, dfs, bfs, matrix]
---

# LeetCode 695 — Max Area of Island

**LeetCode:** [Max Area of Island](https://leetcode.com/problems/max-area-of-island/)

## Problem

You are given an `m x n` binary matrix `grid`. An island is a group of `1`s (representing land) connected **4-directionally** (horizontal or vertical). Return the **maximum area** of an island in `grid` (or `0` if there is no island).

**Example:**
```text
Input:  grid = {{0,0,1,0,0},
                {0,1,1,1,0},
                {0,0,1,0,0}}
Output: 5
Explanation: The central cross-shaped island consists of 5 connected land cells.
```

---

## Optimal Approach: In-Place Subtree Area Aggregation DFS

### 1. Core Intuition

Extend Number of Islands (LC 200) so `dfs(r, c)` sinks visited `1`s to `0` while returning the exact cell count of the connected component:
$$\text{area}(r, c) = 1 + \text{area}(r + 1, c) + \text{area}(r - 1, c) + \text{area}(r, c + 1) + \text{area}(r, c - 1)$$
Track `maxArea = max(maxArea, dfs(grid, r, c))` across all unvisited land cells.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
    int dfs(vector<vector<int>>& grid, int r, int c) {
        int rows = static_cast<int>(grid.size());
        int cols = static_cast<int>(grid[0].size());

        if (r < 0 || r >= rows || c < 0 || c >= cols || grid[r][c] == 0) {
            return 0;
        }

        grid[r][c] = 0;
        return 1 + dfs(grid, r + 1, c)
                 + dfs(grid, r - 1, c)
                 + dfs(grid, r, c + 1)
                 + dfs(grid, r, c - 1);
    }

public:
    int maxAreaOfIsland(vector<vector<int>>& grid) {
        int rows = static_cast<int>(grid.size());
        int cols = static_cast<int>(grid[0].size());
        int maxArea = 0;

        for (int r = 0; r < rows; ++r) {
            for (int c = 0; c < cols; ++c) {
                if (grid[r][c] == 1) {
                    maxArea = max(maxArea, dfs(grid, r, c));
                }
            }
        }

        return maxArea;
    }
};
```

### 3. Detailed Dry Run

**Input:** `grid` from example (`3 x 5`)

- `(0, 2) == 1`: sets `(0, 2) = 0`, recurses down to `(1, 2)` which visits `(2, 2)`, `(1, 3)`, and `(1, 1)` $\rightarrow$ returns `1 + 1 + 1 + 1 + 1 = 5`.
- `maxArea = max(0, 5) = 5`.
- All remaining cells are `0`.

**Final Output:** `5`

### 4. Why This Works

Setting `grid[r][c] = 0` immediately upon entry guarantees each land cell contributes `1` to the recursive sum exactly once without double-counting shared neighbors.

### 5. Important Edge Cases & Follow-Ups

- **Grid with only `0`s:** Loop never triggers `dfs`, returning initial `maxArea = 0`.
- **Follow-up — Dynamic land additions (`addLand(r, c)`):** Use **Disjoint Set Union (Union-Find)** maintaining component `sz[root]` to merge adjacent islands and query max area in $O(\alpha(M \cdot N))$ per update (LC 305).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(M \cdot N)$ | Every cell is visited and zeroed at most once. |
| **Space** | $O(M \cdot N)$ | Worst-case DFS call stack when all cells form a single contiguous island. |

> **Interview Pattern:** Component-Size Return DFS (`return 1 + sum(neighbors)`). Standard pattern for measuring connected component size or perimeter (LC 463).
