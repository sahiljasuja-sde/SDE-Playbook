---
title: "Max Area of Island – LeetCode 695 (Medium)"
order: 2021
difficulty: Medium
subsection: "BFS: Shortest Path and Level-Based Traversal"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Bloomberg, Apple]
leetcode: https://leetcode.com/problems/max-area-of-island/
---
# Max Area of Island – LeetCode 695 (Medium)

* **LeetCode Link:** [LeetCode 695 – Max Area of Island](https://leetcode.com/problems/max-area-of-island/)
* **Priority:** **P1 – Must Do** *(Essential interview pattern)*
* **Topic & Difficulty:** Matrix Connected Components / Subtree Area Accumulation (DFS / BFS) — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft, Bloomberg, Apple

---

## 1. Topic Explanation: Computing Component Size During Flood Fill
*Max Area of Island* extends *Number of Islands* by tracking the **number of `'1'` cells (`area`)** inside each connected component of `1`s and returning the maximum `area` across all islands (or `0` if there are no `1`s).

In DFS, a cell `(r, c)` with `grid[r][c] == 1` contributes `1` plus the sum of areas returned by all 4 valid unvisited neighbors:
`area = 1 + sum(dfs(nr, nc))`.

---

## 2. Problem Explanation
You are given an $m \times n$ binary matrix `grid`. An **island** is a group of `1`s (representing land) connected **4-directionally** (horizontal or vertical). You may assume all four edges of the grid are surrounded by water (`0`).

The **area** of an island is the number of cells with a value `1` in the island. Return the **maximum area of an island** in `grid`. If there is no island, return `0`.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
grid = [[0,0,1,0,0,0,0,1,0,0,0,0,0],
        [0,0,0,0,0,0,0,1,1,1,0,0,0],
        [0,1,1,0,1,0,0,0,0,0,0,0,0],
        [0,1,0,0,1,1,0,0,1,0,1,0,0],
        [0,1,0,0,1,1,0,0,1,1,1,0,0],
        [0,0,0,0,0,0,0,0,0,0,1,0,0],
        [0,0,0,0,0,0,0,1,1,1,0,0,0],
        [0,0,0,0,0,0,0,1,1,0,0,0,0]]
```
* The largest island (at bottom-right / center-right) contains **`6`** cells $\rightarrow$ return **`6`**.

---

## 4. C++ Code Solutions

### Approach 1: DFS Area Sum
```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
public:
    int dr[4] = {-1, 1, 0, 0};
    int dc[4] = {0, 0, -1, 1};

    int dfsArea(int r, int c, vector<vector<int>>& grid) {
        int m = static_cast<int>(grid.size());
        int n = static_cast<int>(grid[0].size());

        grid[r][c] = 0; // Mark visited
        int area = 1;

        for (int d = 0; d < 4; ++d) {
            int nr = r + dr[d];
            int nc = c + dc[d];
            if (nr >= 0 && nr < m && nc >= 0 && nc < n && grid[nr][nc] == 1) {
                area += dfsArea(nr, nc, grid);
            }
        }
        return area;
    }

    int maxAreaOfIsland(vector<vector<int>>& grid) {
        int m = static_cast<int>(grid.size());
        int n = static_cast<int>(grid[0].size());
        int maxArea = 0;

        for (int r = 0; r < m; ++r) {
            for (int c = 0; c < n; ++c) {
                if (grid[r][c] == 1) {
                    maxArea = max(maxArea, dfsArea(r, c, grid));
                }
            }
        }

        return maxArea;
    }
};
```

### Approach 2: BFS Area Count
```cpp
#include <vector>
#include <queue>
#include <algorithm>
using namespace std;

class SolutionBFS {
public:
    int maxAreaOfIsland(vector<vector<int>>& grid) {
        int m = static_cast<int>(grid.size());
        int n = static_cast<int>(grid[0].size());
        int maxArea = 0;

        int dr[4] = {-1, 1, 0, 0};
        int dc[4] = {0, 0, -1, 1};

        for (int r = 0; r < m; ++r) {
            for (int c = 0; c < n; ++c) {
                if (grid[r][c] == 1) {
                    int area = 0;
                    queue<pair<int, int>> q;
                    grid[r][c] = 0;
                    q.push({r, c});

                    while (!q.empty()) {
                        auto [cr, cc] = q.front();
                        q.pop();
                        ++area;

                        for (int d = 0; d < 4; ++d) {
                            int nr = cr + dr[d];
                            int nc = cc + dc[d];
                            if (nr >= 0 && nr < m && nc >= 0 && nc < n && grid[nr][nc] == 1) {
                                grid[nr][nc] = 0;
                                q.push({nr, nc});
                            }
                        }
                    }

                    maxArea = max(maxArea, area);
                }
            }
        }

        return maxArea;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **`int area = 1;` (DFS):** Counts the current land cell `(r, c)` before adding areas of reachable unvisited neighbors.
* **`maxArea = max(maxArea, area);`:** Updates the global best island area after each connected component finishes.

---

## 6. Key Intuition & Complexity

### Key Intuition
* Flood-filling each connected component of `1`s lets us count its exact node count (`area`) and take the maximum across all components.

### Complexity Analysis
* **Time Complexity:** $O(M \cdot N)$ — each cell is visited at most once.
* **Space Complexity:** $O(M \cdot N)$ worst-case recursion depth / queue size.

---

## 7. Common Mistakes to Avoid
* **Initializing `area = 0` inside `dfsArea` instead of `1`:** Undercounts every island by 1.
* **Returning `1` when `grid` has all `0`s:** `maxArea` starts at `0`, so all-water grids properly return `0`.

---

## 8. Follow-Up Questions
1. **What if we can flip at most one `0` to `1` to join islands (like *Making A Large Island*, LC 827)?** Label each island with a unique `id >= 2` and store its `area[id]`; then for each `0` cell, sum `area[id]` over its *distinct* neighboring island IDs plus `1`.
