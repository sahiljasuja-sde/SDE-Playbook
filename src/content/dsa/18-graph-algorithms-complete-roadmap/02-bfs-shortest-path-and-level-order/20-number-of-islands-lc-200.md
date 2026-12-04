---
title: "Number of Islands – LeetCode 200 (Medium)"
order: 2020
difficulty: Medium
subsection: "BFS: Shortest Path and Level-Based Traversal"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Apple, Bloomberg, Uber, Goldman Sachs]
leetcode: https://leetcode.com/problems/number-of-islands/
---
# Number of Islands – LeetCode 200 (Medium)

* **LeetCode Link:** [LeetCode 200 – Number of Islands](https://leetcode.com/problems/number-of-islands/)
* **Priority:** **P1 – Must Do** *(Essential interview pattern)*
* **Topic & Difficulty:** Matrix & Grid Connected Components (DFS / BFS Flood Fill) — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft, Apple, Bloomberg, Uber, Goldman Sachs

---

## 1. Topic Explanation: Connected Components on a 2D Grid
A 2D grid of `'1'` (land) and `'0'` (water) is an implicit graph where each `'1'` cell is a vertex with edges to horizontally and vertically adjacent `'1'` cells (**4-directional**, not diagonal).

An **island** is a connected component of `'1'`s. Scanning every cell `(r, c)` in the grid:
* Whenever we find an unvisited `'1'`, we increment `islands++` and run **DFS or BFS** to flood-fill (mark visited) every `'1'` reachable from `(r, c)` so it isn't counted again.

---

## 2. Problem Explanation
Given an $m \times n$ 2D binary grid `grid` which represents a map of `'1'`s (land) and `'0'`s (water), return the **number of islands**.

An island is surrounded by water and is formed by connecting adjacent lands **horizontally or vertically**. You may assume all four edges of the grid are all surrounded by water.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
grid = [
  ["1","1","0","0","0"],
  ["1","1","0","0","0"],
  ["0","0","1","0","0"],
  ["0","0","0","1","1"]
]
```
* **Island 1:** Top-left 4 cells (`(0,0), (0,1), (1,0), (1,1)`).
* **Island 2:** Center cell `(2,2)`.
* **Island 3:** Bottom-right two cells `(3,3), (3,4)`.
* Total islands = **`3`**.

---

## 4. C++ Code Solutions

### Approach 1: DFS Flood Fill (In-Place Marking)
```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int dr[4] = {-1, 1, 0, 0};
    int dc[4] = {0, 0, -1, 1};

    void dfs(int r, int c, vector<vector<char>>& grid) {
        int m = static_cast<int>(grid.size());
        int n = static_cast<int>(grid[0].size());

        grid[r][c] = '0'; // Sink/mark land as visited

        for (int d = 0; d < 4; ++d) {
            int nr = r + dr[d];
            int nc = c + dc[d];
            if (nr >= 0 && nr < m && nc >= 0 && nc < n && grid[nr][nc] == '1') {
                dfs(nr, nc, grid);
            }
        }
    }

    int numIslands(vector<vector<char>>& grid) {
        int m = static_cast<int>(grid.size());
        int n = static_cast<int>(grid[0].size());
        int islands = 0;

        for (int r = 0; r < m; ++r) {
            for (int c = 0; c < n; ++c) {
                if (grid[r][c] == '1') {
                    ++islands;
                    dfs(r, c, grid);
                }
            }
        }

        return islands;
    }
};
```

### Approach 2: BFS Flood Fill
```cpp
#include <vector>
#include <queue>
using namespace std;

class SolutionBFS {
public:
    int numIslands(vector<vector<char>>& grid) {
        int m = static_cast<int>(grid.size());
        int n = static_cast<int>(grid[0].size());
        int islands = 0;

        int dr[4] = {-1, 1, 0, 0};
        int dc[4] = {0, 0, -1, 1};

        for (int r = 0; r < m; ++r) {
            for (int c = 0; c < n; ++c) {
                if (grid[r][c] == '1') {
                    ++islands;
                    queue<pair<int, int>> q;
                    grid[r][c] = '0';
                    q.push({r, c});

                    while (!q.empty()) {
                        auto [cr, cc] = q.front();
                        q.pop();

                        for (int d = 0; d < 4; ++d) {
                            int nr = cr + dr[d];
                            int nc = cc + dc[d];
                            if (nr >= 0 && nr < m && nc >= 0 && nc < n && grid[nr][nc] == '1') {
                                grid[nr][nc] = '0';
                                q.push({nr, nc});
                            }
                        }
                    }
                }
            }
        }

        return islands;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **`grid[r][c] = '0';`:** Sinks the land cell immediately upon entering DFS or pushing to the BFS queue so no other path re-explores it.
* **Incrementing `islands` in the outer loop:** Every `'1'` encountered in the top-left-to-bottom-right scan that is still `'1'` starts a brand-new island component.

---

## 6. Key Intuition & Complexity

### Key Intuition
* Counting islands on a 2D grid is the grid equivalent of counting connected components in an undirected graph.

### Complexity Analysis
* **Time Complexity:** $O(M \cdot N)$ — each of the $MN$ cells is inspected once in the outer loop and visited at most once during flood fill.
* **Space Complexity:** $O(M \cdot N)$ worst-case recursion depth / queue size when the entire grid is `'1'`.

---

## 7. Common Mistakes to Avoid
* **Checking diagonals (`8` directions instead of `4`):** Diagonal `'1'`s are **not** connected in standard Number of Islands.
* **Forgetting bounds checks (`nr >= 0 && nr < m && nc >= 0 && nc < n`):** Causes out-of-bounds access.

---

## 8. Follow-Up Questions
1. **What if the grid is huge and streamed row-by-row or updated dynamically with land additions (`addLand(r, c)`)?** Use **Disjoint Set Union (DSU)** (*Number of Islands II*, LC 305).
2. **How do you avoid mutating `grid`?** Keep a `vector<vector<bool>> visited(m, vector<bool>(n, false))`.
