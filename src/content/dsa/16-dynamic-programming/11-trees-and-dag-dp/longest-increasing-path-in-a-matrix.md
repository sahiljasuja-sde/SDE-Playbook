---
title: Longest Increasing Path in a Matrix
order: 1098
difficulty: Hard
leetcode: https://leetcode.com/problems/longest-increasing-path-in-a-matrix/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, dag-dp, memoization, matrix]
subsection: "Dynamic Programming - Trees and DAG DP"
---

# LeetCode 329 — Longest Increasing Path in a Matrix

**LeetCode:** [Longest Increasing Path in a Matrix](https://leetcode.com/problems/longest-increasing-path-in-a-matrix/)

## Problem

Given an `m x n` integers `matrix`, return *the length of the longest increasing path in `matrix`*. From each cell, you can either move in four directions: left, right, up, or down. You **may not** move **diagonally** or move **outside the boundary** (i.e., wrap-around is not allowed).

**Example:**
```text
Input:  matrix = {{9, 9, 4},
                  {6, 6, 8},
                  {2, 1, 1}}
Output: 4
Explanation: The longest strictly increasing path is 1 -> 2 -> 6 -> 9 (length 4).
```

---

## Optimal Approach: Implicit-DAG Top-Down Memoized DFS ($O(M \cdot N)$)

### 1. Core Intuition

Draw a directed edge from cell `(r, c)` to adjacent cell `(nr, nc)` whenever **`matrix[nr][nc] > matrix[r][c]`**. Because cell values along any directed path are **strictly increasing**, no cycle can ever exist—making the grid an **implicit Directed Acyclic Graph (DAG)**!
- Because the graph is a DAG, top-down memoization `memo[r][c]` (longest strictly increasing path starting at `(r, c)`, initialized to `0`) needs **no `visited` array** and evaluates each cell at most once:
  $$\text{memo}[r][c] = 1 + \max_{\substack{(nr, nc) \in \text{adj}(r, c) \\ \text{matrix}[nr][nc] > \text{matrix}[r][c]}} \text{memo}[nr][nc]$$

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <array>
#include <vector>
using namespace std;

class Solution {
    static constexpr array<array<int, 2>, 4> DIRS = {{{-1, 0}, {1, 0}, {0, -1}, {0, 1}}};

public:
    int longestIncreasingPath(vector<vector<int>>& matrix) {
        int m = static_cast<int>(matrix.size());
        int n = static_cast<int>(matrix[0].size());
        vector<vector<int>> memo(m, vector<int>(n, 0));

        auto dfs = [&](auto& self, int r, int c) -> int {
            if (memo[r][c] != 0) {
                return memo[r][c];
            }

            int best = 1;
            for (const auto& [dr, dc] : DIRS) {
                int nr = r + dr;
                int nc = c + dc;
                if (nr >= 0 && nr < m && nc >= 0 && nc < n && matrix[nr][nc] > matrix[r][c]) {
                    best = max(best, 1 + self(self, nr, nc));
                }
            }

            return memo[r][c] = best;
        };

        int maxPath = 0;
        for (int r = 0; r < m; ++r) {
            for (int c = 0; c < n; ++c) {
                maxPath = max(maxPath, dfs(dfs, r, c));
            }
        }

        return maxPath;
    }
};
```

### 3. Detailed Dry Run

**Input:** `matrix = {{9, 9, 4}, {6, 6, 8}, {2, 1, 1}}`

- `(0, 0) = 9` and `(0, 1) = 9`: no strictly larger neighbors $\rightarrow$ `memo[0][0] = 1, memo[0][1] = 1`.
- `(1, 0) = 6`: neighbor `(0, 0) = 9 > 6` $\rightarrow$ `memo[1][0] = 1 + 1 = 2`.
- `(2, 0) = 2`: neighbor `(1, 0) = 6 > 2` $\rightarrow$ `memo[2][0] = 1 + 2 = 3`.
- `(2, 1) = 1`: neighbor `(2, 0) = 2 > 1` $\rightarrow$ `memo[2][1] = 1 + 3 = 4`.
- Global maximum across all cells = `4`.

**Final Output:** `4`

### 4. Why This Works

Strict monotonicity (`matrix[nr][nc] > matrix[r][c]`) guarantees a strict topological ordering by cell value, so `memo[r][c] != 0` safely serves as both the "already solved" guard and cached longest-path length.

### 5. Important Edge Cases & Follow-Ups

- **All equal values (`matrix = {{7, 7}, {7, 7}}`):** Strict `>` prevents any edge transitions, setting `memo[r][c] = 1` everywhere and returning `1`.
- **Follow-up — Bottom-Up Kahn's Topological Sort (Peeling Onions):** Repeatedly peel cells with out-degree `0` (local maxima) layer by layer via BFS to avoid recursion stack depth on $200 \times 200$ grids.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(M \cdot N)$ | Each cell is computed once and inspects at most 4 outgoing edges. |
| **Space** | $O(M \cdot N)$ | Stores the `M x N` `memo` grid and worst-case $O(M \cdot N)$ recursion depth. |

> **Interview Pattern:** Monotonic Grid-to-DAG Memoization (`strict inequality` $\implies$ `acyclic` $\implies$ `memoized DFS without visited set`).
