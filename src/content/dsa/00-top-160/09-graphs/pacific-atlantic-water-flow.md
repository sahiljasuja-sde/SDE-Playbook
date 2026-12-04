---
title: Pacific Atlantic Water Flow
order: 92
subsection: "Graphs"
difficulty: Medium
leetcode: https://leetcode.com/problems/pacific-atlantic-water-flow/
tags: [dsa, cpp, faang-160, graphs, dfs, bfs, bit-manipulation, matrix]
---

# LeetCode 417 — Pacific Atlantic Water Flow

**LeetCode:** [Pacific Atlantic Water Flow](https://leetcode.com/problems/pacific-atlantic-water-flow/)

## Problem

There is an `m x n` rectangular island that borders both the **Pacific Ocean** (top and left edges) and the **Atlantic Ocean** (bottom and right edges). Rain water can flow to neighboring cells directly north, south, east, and west if the neighboring cell's height is **less than or equal to** the current cell's height. Return a 2D list of grid coordinates `result` where `result[i] = [r_i, c_i]` denotes that rain water can flow from cell `(r_i, c_i)` to **both** the Pacific and Atlantic oceans.

**Example:**
```text
Input:  heights = {{1, 2, 2, 3, 5},
                   {3, 2, 3, 4, 4},
                   {2, 4, 5, 3, 1},
                   {6, 7, 1, 4, 5},
                   {5, 1, 1, 2, 4}}
Output: {{0, 4}, {1, 3}, {1, 4}, {2, 2}, {3, 0}, {3, 1}, {4, 0}}
Explanation: Flowing uphill (>=) from both ocean coastlines with a 2-bit reachability mask finds all dual-ocean cells in O(M * N).
```

---

## Optimal Approach: Reverse Uphill Multi-Source DFS with 2-Bit Reachability Mask

### 1. Core Intuition

Simulating downhill flow independently from every cell takes $O(M^2 N^2)$ time. Instead, reverse the flow direction and climb **uphill (`heights[nr][nc] >= heights[r][c]`)** starting directly from each ocean's shoreline:
1. Maintain a single `vector<vector<uint8_t>> reach(rows, vector<uint8_t>(cols, 0))` bitmask grid:
   - Bit `1` (`0b01`): reachable from the **Pacific Ocean** (top row `r == 0` and left column `c == 0`).
   - Bit `2` (`0b10`): reachable from the **Atlantic Ocean** (bottom row `r == rows - 1` and right column `c == cols - 1`).
2. Run `dfs(r, c, oceanBit)` along all Pacific border cells with `oceanBit = 1`, and along all Atlantic border cells with `oceanBit = 2`.
3. Collect all coordinates `(r, c)` where `reach[r][c] == 3` (`0b11`).

### 2. Optimal C++ Solution

```cpp
#include <array>
#include <cstdint>
#include <utility>
#include <vector>
using namespace std;

class Solution {
    static constexpr array<pair<int, int>, 4> kDirs = {{{1, 0}, {-1, 0}, {0, 1}, {0, -1}}};

    void dfs(const vector<vector<int>>& heights, int r, int c, uint8_t oceanBit,
             vector<vector<uint8_t>>& reach) {
        if (reach[r][c] & oceanBit) return;
        reach[r][c] |= oceanBit;

        int rows = static_cast<int>(heights.size());
        int cols = static_cast<int>(heights[0].size());

        for (auto [dr, dc] : kDirs) {
            int nr = r + dr;
            int nc = c + dc;
            if (nr >= 0 && nr < rows && nc >= 0 && nc < cols &&
                !(reach[nr][nc] & oceanBit) && heights[nr][nc] >= heights[r][c]) {
                dfs(heights, nr, nc, oceanBit, reach);
            }
        }
    }

public:
    vector<vector<int>> pacificAtlantic(vector<vector<int>>& heights) {
        int rows = static_cast<int>(heights.size());
        int cols = static_cast<int>(heights[0].size());
        vector<vector<uint8_t>> reach(rows, vector<uint8_t>(cols, 0));

        for (int r = 0; r < rows; ++r) {
            dfs(heights, r, 0, 1, reach);        // Left edge -> Pacific
            dfs(heights, r, cols - 1, 2, reach); // Right edge -> Atlantic
        }
        for (int c = 0; c < cols; ++c) {
            dfs(heights, 0, c, 1, reach);        // Top edge -> Pacific
            dfs(heights, rows - 1, c, 2, reach); // Bottom edge -> Atlantic
        }

        vector<vector<int>> res;
        for (int r = 0; r < rows; ++r) {
            for (int c = 0; c < cols; ++c) {
                if (reach[r][c] == 3) {
                    res.push_back({r, c});
                }
            }
        }

        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `heights` from example (`5 x 5`)

- Pacific DFS (`oceanBit = 1`) climbs from row `0` and col `0` across equal/higher ridges (`(0,4)`, `(1,3)`, `(1,4)`, `(2,2)`, `(3,0)`, `(3,1)`, `(4,0)`).
- Atlantic DFS (`oceanBit = 2`) climbs from row `4` and col `4` across equal/higher ridges.
- Cells with `reach[r][c] == (1 | 2) == 3`: `{{0, 4}, {1, 3}, {1, 4}, {2, 2}, {3, 0}, {3, 1}, {4, 0}}`.

**Final Output:** `{{0, 4}, {1, 3}, {1, 4}, {2, 2}, {3, 0}, {3, 1}, {4, 0}}`

### 4. Why This Works

Consolidating two separate `visited` matrices into a single `uint8_t` bitmask table (`1`, `2`, `3`) cuts auxiliary memory in half while guaranteeing each cell is visited at most once per ocean.

### 5. Important Edge Cases & Follow-Ups

- **`1 x 1` grid (`heights = {{1}}`):** `(0, 0)` lies on all four borders, receives both bit `1` and bit `2` (`reach[0][0] == 3`), and returns `{{0, 0}}`.
- **Flat plateau (`all heights equal`):** `>=` allows reverse flow across equal heights, returning all `M * N` cells.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(M \cdot N)$ | Each cell is explored at most once for Pacific (`bit 1`) and once for Atlantic (`bit 2`). |
| **Space** | $O(M \cdot N)$ | Compact `uint8_t` reachability grid plus $O(M \cdot N)$ worst-case DFS call stack. |

> **Interview Pattern:** Reverse Shoreline Traversal + 2-Bit Reachability Bitmask (`reach[r][c] == 3`). Always invert multi-destination reachability queries to start from the destinations.
