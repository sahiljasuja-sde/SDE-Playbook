---
title: "Shortest Path in Binary Matrix – LeetCode 1091 (Medium)"
order: 2012
difficulty: Medium
subsection: "BFS: Shortest Path and Level-Based Traversal"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Bloomberg, Uber]
leetcode: https://leetcode.com/problems/shortest-path-in-binary-matrix/
---
# Shortest Path in Binary Matrix – LeetCode 1091 (Medium)

* **LeetCode Link:** [LeetCode 1091 – Shortest Path in Binary Matrix](https://leetcode.com/problems/shortest-path-in-binary-matrix/)
* **Priority:** **P1 – Must Do** *(Essential interview pattern)*
* **Topic & Difficulty:** BFS – Shortest Path on 8-Directional Grid — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft, Bloomberg, Uber

---

## 1. Topic Explanation: 8-Directional BFS & Path Length vs. Edge Count
Unlike standard 4-directional grid traversal (`up, down, left, right`), a binary matrix with **8-directional movement** allows stepping diagonally as well (`8` neighbors: `(-1,-1), (-1,0), (-1,1), (0,-1), (0,1), (1,-1), (1,0), (1,1)`).

* **Clear vs. Blocked Cells:** You may only travel through cells where `grid[r][c] == 0`.
* **Path Length Definition:** A **clear path** starts at `(0, 0)` (which has path length `1` if `grid[0][0] == 0`) and ends at `(n - 1, n - 1)`. Each step to an adjacent `0` cell increases the path length by `1`.

---

## 2. Problem Explanation
Given an $n \times n$ binary matrix `grid`, return the **length of the shortest clear path** in the matrix. If there is no clear path, return `-1`.

A clear path from top-left `(0, 0)` to bottom-right `(n - 1, n - 1)` consists of visited cells `c_1, c_2, ..., c_k` such that:
* `c_1` is `(0, 0)` and `c_k` is `(n - 1, n - 1)`.
* `grid[c_i] == 0` for all `1 <= i <= k`.
* Adjacent cells `c_i` and `c_{i+1}` are 8-directionally connected.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
grid = [[0, 1],
        [1, 0]]
```
* Start at `(0, 0)` (`length = 1`).
* Move diagonally to `(1, 1)` (`length = 2`).
* Reached `(1, 1)` $\rightarrow$ return **`2`**.

### Example 2
```text
grid = [[0, 0, 0],
        [1, 1, 0],
        [1, 1, 0]]
```
* `(0, 0)` (`len=1`) $\to$ `(0, 1)` (`len=2`) $\to$ `(0, 2)` (`len=3`) $\to$ `(1, 2)` (`len=4`) $\to$ `(2, 2)` (`len=5`).
* Shortest path length = **`5`**.

### Example 3 (Start or End Blocked)
* If `grid[0][0] == 1` or `grid[n - 1][n - 1] == 1`, no valid clear path exists $\rightarrow$ return **`-1`**.

---

## 4. C++ Code Solution

```cpp
#include <vector>
#include <queue>
#include <tuple>
using namespace std;

class Solution {
public:
    int shortestPathBinaryMatrix(vector<vector<int>>& grid) {
        int n = static_cast<int>(grid.size());
        if (grid[0][0] == 1 || grid[n - 1][n - 1] == 1) {
            return -1;
        }
        if (n == 1) {
            return 1;
        }

        queue<tuple<int, int, int>> q; // {row, col, pathLength}
        q.push({0, 0, 1});
        grid[0][0] = 1; // Mark visited in-place

        int dr[8] = {-1, -1, -1,  0, 0,  1, 1, 1};
        int dc[8] = {-1,  0,  1, -1, 1, -1, 0, 1};

        while (!q.empty()) {
            auto [r, c, len] = q.front();
            q.pop();

            for (int d = 0; d < 8; ++d) {
                int nr = r + dr[d];
                int nc = c + dc[d];

                if (nr >= 0 && nr < n && nc >= 0 && nc < n && grid[nr][nc] == 0) {
                    if (nr == n - 1 && nc == n - 1) {
                        return len + 1;
                    }
                    grid[nr][nc] = 1;
                    q.push({nr, nc, len + 1});
                }
            }
        }

        return -1;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **Boundary & `n == 1` checks:** If `(0, 0)` or `(n - 1, n - 1)` is `1`, return `-1`. If `n == 1` and `grid[0][0] == 0`, `(0, 0)` is already `(n - 1, n - 1)`, so path length is `1`.
* **Starting length `1`:** The problem defines path length as the **number of cells** on the path (`(0, 0)` itself counts as 1 cell), so we initialize with `len = 1`.
* **8-direction arrays (`dr[8]`, `dc[8]`):** Iterates over all 8 surrounding offsets while skipping `(0, 0)` (not in the list).

---

## 6. Key Intuition & Complexity

### Key Intuition
* Every valid step between adjacent `0` cells costs `1`, so level-order BFS guarantees the first arrival at `(n - 1, n - 1)` has the minimum number of cells.

### Complexity Analysis
* **Time Complexity:** $O(n^2)$ — each of the $n^2$ cells is enqueued at most once and checks up to 8 neighbors.
* **Space Complexity:** $O(n^2)$ worst-case queue size when mutating `grid` in-place.

---

## 7. Common Mistakes to Avoid
* **Using 4 directions instead of 8:** Misses diagonal shortcuts.
* **Returning `len` instead of `len + 1` on early exit at `(n - 1, n - 1)`:** When popping `(r, c)` with `len`, a neighbor `(nr, nc)` is one step further (`len + 1`).
* **Forgetting `n == 1`:** Without `if (n == 1) return 1;`, `(0, 0)` would be marked `1` and queue would empty returning `-1`.

---

## 8. Follow-Up Questions
1. **How can you avoid mutating `grid`?** Use a `vector<vector<bool>> visited(n, vector<bool>(n, false))`.
2. **What if cells have weights (`0` or `1` cost to step through) instead of binary obstacles?** Use 0-1 BFS (`deque`) or Dijkstra's algorithm.
