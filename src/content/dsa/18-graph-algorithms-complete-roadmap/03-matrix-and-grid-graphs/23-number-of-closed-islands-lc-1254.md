---
title: "Number of Closed Islands – LeetCode 1254 (Medium)"
order: 2123
difficulty: Medium
subsection: "Matrix and Grid-Based Graph Problems"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Bloomberg]
leetcode: https://leetcode.com/problems/number-of-closed-islands/
---
# Number of Closed Islands – LeetCode 1254 (Medium)

* **LeetCode Link:** [LeetCode 1254 – Number of Closed Islands](https://leetcode.com/problems/number-of-closed-islands/)
* **Priority:** **P2 – Important** *(Common variation & deeper understanding)*
* **Topic & Difficulty:** Matrix Boundary Elimination + Island Component Counting — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft, Bloomberg

---

## 1. Topic Explanation: Land vs. Water Encoding & Boundary Elimination
Notice the grid encoding convention here:
* `0` represents **land**
* `1` represents **water**

A **closed island** is a connected component of `0`s (land) **completely surrounded** by `1`s (water) on all 4 sides—meaning **none of its `0` cells lie on or connect to the outer boundary** of `grid` (because cells on the boundary are not surrounded on all 4 sides by the grid).

Two-step elimination pattern:
1. **Sink boundary-connected `0`s:** Run DFS/BFS from every `0` on the outer border and convert all connected `0`s to `1` (water).
2. **Count remaining `0` components:** Run standard flood fill across the interior (`1 .. m-2`, `1 .. n-2`) and increment `closedIslands` for each remaining `0` component.

---

## 2. Problem Explanation
Given a 2D `grid` consisting of `0`s (land) and `1`s (water), an **island** is a maximal 4-directionally connected group of `0`s, and a **closed island** is an island totally surrounded by `1`s (i.e., top, bottom, left, and right cells of every `0` in the island are `1`s, so no `0` touches the grid border).

Return the **number of closed islands**.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
grid = [[1,1,1,1,1,1,1,0],
        [1,0,0,0,0,1,1,0],
        [1,0,1,0,1,1,1,0],
        [1,0,0,0,0,1,0,1],
        [1,1,1,1,1,1,1,0]]
```
* Boundary `0`s on the rightmost column (`(0,7), (1,7), (2,7), (4,7)`) and their connected `0`s are flooded to `1`.
* Remaining `0` islands:
  1. Large ring-like `0` component around `(1,1)..(1,4)` and `(3,1)..(3,4)` $\rightarrow$ **closed island #1**.
  2. Single cell `(3,6)` surrounded by `1`s $\rightarrow$ **closed island #2**.
* Total closed islands = **`2`**.

---

## 4. C++ Code Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int dr[4] = {-1, 1, 0, 0};
    int dc[4] = {0, 0, -1, 1};

    void floodFill(int r, int c, vector<vector<int>>& grid) {
        int m = static_cast<int>(grid.size());
        int n = static_cast<int>(grid[0].size());

        grid[r][c] = 1; // Mark land (0) as water (1)

        for (int d = 0; d < 4; ++d) {
            int nr = r + dr[d];
            int nc = c + dc[d];
            if (nr >= 0 && nr < m && nc >= 0 && nc < n && grid[nr][nc] == 0) {
                floodFill(nr, nc, grid);
            }
        }
    }

    int closedIsland(vector<vector<int>>& grid) {
        int m = static_cast<int>(grid.size());
        int n = static_cast<int>(grid[0].size());

        // Step 1: Flood all land (0) connected to the border
        for (int r = 0; r < m; ++r) {
            for (int c = 0; c < n; ++c) {
                bool isBorder = (r == 0 || r == m - 1 || c == 0 || c == n - 1);
                if (isBorder && grid[r][c] == 0) {
                    floodFill(r, c, grid);
                }
            }
        }

        // Step 2: Count remaining enclosed land (0) components
        int closedCount = 0;
        for (int r = 1; r < m - 1; ++r) {
            for (int c = 1; c < n - 1; ++c) {
                if (grid[r][c] == 0) {
                    ++closedCount;
                    floodFill(r, c, grid);
                }
            }
        }

        return closedCount;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **Land is `0` and water is `1`:** We check `grid[nr][nc] == 0` for unvisited land and set `grid[r][c] = 1` to mark visited.
* **Step 1 removes all border-touching land:** Any `0` component touching the perimeter is completely filled with `1`s so it won't be counted in Step 2.
* **Step 2 counts remaining components:** Every remaining `0` inside the grid is guaranteed not to touch the border and is completely enclosed by `1`s.

---

## 6. Key Intuition & Complexity

### Key Intuition
* Eliminating all land connected to the perimeter first turns *Number of Closed Islands* into a standard *Number of Islands* component count on the remaining `0`s.

### Complexity Analysis
* **Time Complexity:** $O(M \cdot N)$ — each cell is visited a small constant number of times across boundary flooding and component counting.
* **Space Complexity:** $O(M \cdot N)$ worst-case recursion stack depth.

---

## 7. Common Mistakes to Avoid
* **Confusing `0` and `1` meanings:** In this problem, `0` is **land** and `1` is **water** (opposite of *Number of Islands*).
* **Forgetting Step 1 (border elimination):** Counts islands that touch the edge of the grid.

---

## 8. Follow-Up Questions
1. **What if we don't want to mutate `grid`?** Keep a `visited` matrix or track a boolean `touchesBorder` during each DFS/BFS traversal and only increment `closedCount` when `!touchesBorder`.
