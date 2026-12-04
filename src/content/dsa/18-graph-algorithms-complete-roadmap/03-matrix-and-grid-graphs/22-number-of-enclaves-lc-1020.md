---
title: "Number of Enclaves – LeetCode 1020 (Medium)"
order: 2122
difficulty: Medium
subsection: "Matrix and Grid-Based Graph Problems"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Uber]
leetcode: https://leetcode.com/problems/number-of-enclaves/
---
# Number of Enclaves – LeetCode 1020 (Medium)

* **LeetCode Link:** [LeetCode 1020 – Number of Enclaves](https://leetcode.com/problems/number-of-enclaves/)
* **Priority:** **P2 – Important** *(Common variation & deeper understanding)*
* **Topic & Difficulty:** Matrix Boundary Flood Fill (Multi-Source BFS / DFS) — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft, Uber

---

## 1. Topic Explanation: Boundary-Anchored Flood Fill
An **enclave** is a land cell (`1`) from which you **cannot** walk off the boundary of the grid in any number of 4-directional steps through `1`s.

Equivalently:
* Any land cell (`1`) connected to a **boundary** land cell (`r == 0 || r == m - 1 || c == 0 || c == n - 1`) **can** walk off the grid—so it is **not** an enclave.
* All remaining `1` cells after flooding from every boundary `1` cell are **enclaves**!

Instead of checking every `1` cell individually to see if it reaches the border, start a **Multi-Source BFS or DFS from all border `1` cells**, sink/mark every reachable `1` as `0` (water), and then simply count how many `1`s remain in the grid.

---

## 2. Problem Explanation
You are given an $m \times n$ binary matrix `grid`, where `0` represents a sea cell and `1` represents a land cell.

A **move** consists of walking from one land cell to another adjacent (**4-directionally**) land cell or walking off the boundary of the grid.

Return the **number of land cells** in `grid` for which we cannot walk off the boundary of the grid in any number of moves.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
grid = [[0,0,0,0],
        [1,0,1,0],
        [0,1,1,0],
        [0,0,0,0]]
```
* Border `1` is at `(1, 0)`. Flooding from `(1, 0)` marks only `(1, 0)` as `0`.
* Remaining `1` cells are `(1, 2)`, `(2, 1)`, and `(2, 2)`—none of which can reach the boundary $\rightarrow$ return **`3`**.

### Example 2 (All Land Touches Border)
```text
grid = [[0,1,1,0],
        [0,0,1,0],
        [0,0,1,0],
        [0,0,0,0]]
```
* Flooding from border `1`s `(0, 1)` and `(0, 2)` sinks `(1, 2)` and `(2, 2)`.
* Zero `1` cells remain $\rightarrow$ return **`0`**.

---

## 4. C++ Code Solutions

### Approach 1: Multi-Source BFS From Boundary Land Cells
```cpp
#include <vector>
#include <queue>
using namespace std;

class Solution {
public:
    int numEnclaves(vector<vector<int>>& grid) {
        int m = static_cast<int>(grid.size());
        int n = static_cast<int>(grid[0].size());

        queue<pair<int, int>> q;

        // Seed queue with all boundary land cells
        for (int r = 0; r < m; ++r) {
            for (int c = 0; c < n; ++c) {
                bool isBorder = (r == 0 || r == m - 1 || c == 0 || c == n - 1);
                if (isBorder && grid[r][c] == 1) {
                    grid[r][c] = 0;
                    q.push({r, c});
                }
            }
        }

        int dr[4] = {-1, 1, 0, 0};
        int dc[4] = {0, 0, -1, 1};

        while (!q.empty()) {
            auto [r, c] = q.front();
            q.pop();

            for (int d = 0; d < 4; ++d) {
                int nr = r + dr[d];
                int nc = c + dc[d];
                if (nr >= 0 && nr < m && nc >= 0 && nc < n && grid[nr][nc] == 1) {
                    grid[nr][nc] = 0;
                    q.push({nr, nc});
                }
            }
        }

        int enclaves = 0;
        for (int r = 0; r < m; ++r) {
            for (int c = 0; c < n; ++c) {
                if (grid[r][c] == 1) {
                    ++enclaves;
                }
            }
        }

        return enclaves;
    }
};
```

### Approach 2: DFS From Boundary Land Cells
```cpp
#include <vector>
using namespace std;

class SolutionDFS {
public:
    int dr[4] = {-1, 1, 0, 0};
    int dc[4] = {0, 0, -1, 1};

    void dfsSink(int r, int c, vector<vector<int>>& grid) {
        int m = static_cast<int>(grid.size());
        int n = static_cast<int>(grid[0].size());
        grid[r][c] = 0;

        for (int d = 0; d < 4; ++d) {
            int nr = r + dr[d];
            int nc = c + dc[d];
            if (nr >= 0 && nr < m && nc >= 0 && nc < n && grid[nr][nc] == 1) {
                dfsSink(nr, nc, grid);
            }
        }
    }

    int numEnclaves(vector<vector<int>>& grid) {
        int m = static_cast<int>(grid.size());
        int n = static_cast<int>(grid[0].size());

        for (int r = 0; r < m; ++r) {
            for (int c = 0; c < n; ++c) {
                bool isBorder = (r == 0 || r == m - 1 || c == 0 || c == n - 1);
                if (isBorder && grid[r][c] == 1) {
                    dfsSink(r, c, grid);
                }
            }
        }

        int enclaves = 0;
        for (int r = 0; r < m; ++r) {
            for (int c = 0; c < n; ++c) {
                if (grid[r][c] == 1) ++enclaves;
            }
        }
        return enclaves;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **Boundary scan (`isBorder`):** Identifies every cell along the top row, bottom row, left column, or right column that holds `1`, marks it `0`, and enqueues it.
* **Flooding connected land:** Every `1` reachable from any boundary `1` is flipped to `0`, eliminating all non-enclave land cells.
* **Final counting pass:** Any `1` still present in `grid` belongs to an inland component completely cut off from the boundary.

---

## 6. Key Intuition & Complexity

### Key Intuition
* Instead of asking *"Can this interior land cell reach the edge?"*, ask *"Which land cells are reachable from the edge?"*—then subtract or count what remains.

### Complexity Analysis
* **Time Complexity:** $O(M \cdot N)$ — each cell is visited at most once during boundary flooding plus one linear scan to count remaining `1`s.
* **Space Complexity:** $O(M \cdot N)$ worst-case queue / recursion depth when mutating `grid` in-place.

---

## 7. Common Mistakes to Avoid
* **Counting *components* instead of *land cells*:** *Number of Enclaves* asks for the count of **land cells** (`1`s), whereas *Number of Closed Islands* asks for the count of **islands** (components).
* **Forgetting single-row or single-column grids (`m == 1` or `n == 1`):** Every cell is on the border, so `0` enclaves remain.

---

## 8. Follow-Up Questions
1. **How does this relate to *Number of Closed Islands* (LeetCode 1254)?** Both flood/eliminate boundary-touching components first, except *Number of Closed Islands* counts **island components** instead of individual land cells.
