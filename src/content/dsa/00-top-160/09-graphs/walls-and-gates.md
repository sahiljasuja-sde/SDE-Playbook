---
title: Walls and Gates
order: 90
subsection: "Graphs"
difficulty: Medium
leetcode: https://leetcode.com/problems/walls-and-gates/
tags: [dsa, cpp, faang-160, graphs, bfs, matrix]
---

# LeetCode 286 — Walls and Gates

**LeetCode:** [Walls and Gates](https://leetcode.com/problems/walls-and-gates/)

## Problem

You are given an `m x n` grid `rooms` initialized with three possible values:
- `-1`: A wall or an obstacle.
- `0`: A gate.
- `INF` (`2147483647`): An empty room.

Fill each empty room with the **distance to its nearest gate**. If it is impossible to reach a gate, it should remain filled with `INF`.

**Example:**
```text
Input:  rooms = {{INF,  -1,   0, INF},
                 {INF, INF, INF,  -1},
                 {INF,  -1, INF,  -1},
                 {  0,  -1, INF, INF}}
Output: {{3, -1, 0,  1},
         {2,  2, 1, -1},
         {1, -1, 2, -1},
         {0, -1, 3,  4}}
Explanation: Enqueuing all gates simultaneously expands a unified BFS wavefront so every empty room is reached first by its closest gate.
```

---

## Optimal Approach: Multi-Source Simultaneous BFS Wavefront

### 1. Core Intuition

Running separate BFS passes from every empty room repeats work across overlapping paths ($O(M^2 N^2)$). Instead, reverse the perspective and start **one single BFS simultaneously from all gates (`0`s)**:
1. Scan `rooms` and push every gate coordinate `(r, c)` with `rooms[r][c] == 0` into `queue<pair<int, int>> q`.
2. Pop `(r, c)` from `q` and inspect its 4 orthogonal neighbors `(nr, nc)`:
   - If `(nr, nc)` is in bounds and `rooms[nr][nc] == INF` (unvisited empty room), set `rooms[nr][nc] = rooms[r][c] + 1` and push `(nr, nc)` into `q`.
   - Because BFS processes cells in non-decreasing order of distance `0, 1, 2, ...`, the **first** wavefront to reach any `INF` cell is guaranteed to come from its nearest gate!

### 2. Optimal C++ Solution

```cpp
#include <array>
#include <climits>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

class Solution {
public:
    void wallsAndGates(vector<vector<int>>& rooms) {
        if (rooms.empty() || rooms[0].empty()) return;

        int rows = static_cast<int>(rooms.size());
        int cols = static_cast<int>(rooms[0].size());
        queue<pair<int, int>> q;

        for (int r = 0; r < rows; ++r) {
            for (int c = 0; c < cols; ++c) {
                if (rooms[r][c] == 0) {
                    q.emplace(r, c);
                }
            }
        }

        constexpr array<pair<int, int>, 4> kDirs = {{{1, 0}, {-1, 0}, {0, 1}, {0, -1}}};

        while (!q.empty()) {
            auto [r, c] = q.front();
            q.pop();

            for (auto [dr, dc] : kDirs) {
                int nr = r + dr;
                int nc = c + dc;
                if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && rooms[nr][nc] == INT_MAX) {
                    rooms[nr][nc] = rooms[r][c] + 1;
                    q.emplace(nr, nc);
                }
            }
        }
    }
};
```

### 3. Detailed Dry Run

**Input:** `rooms` from example (`4 x 4`)

- Init: `q = {(0, 2), (3, 0)}` (both `0`).
- Wave 1 (`dist = 1`): `(0, 2)` updates `(0, 3) = 1` and `(1, 2) = 1`; `(3, 0)` updates `(2, 0) = 1`.
- Wave 2 (`dist = 2`): `(1, 2)` updates `(1, 1) = 2` and `(2, 2) = 2`; `(2, 0)` updates `(1, 0) = 2`.
- Wave 3 (`dist = 3`): `(1, 0)` updates `(0, 0) = 3`; `(2, 2)` updates `(3, 2) = 3`.
- Wave 4 (`dist = 4`): `(3, 2)` updates `(3, 3) = 4`.

**Final Output:** All reachable rooms populated with shortest gate distance

### 4. Why This Works

Checking `rooms[nr][nc] == INT_MAX` simultaneously filters out walls (`-1`), gates (`0`), and already-relaxed empty rooms (`< INT_MAX`) in a single integer comparison.

### 5. Important Edge Cases & Follow-Ups

- **No gates in grid or boxed-in empty rooms:** `q` drains without touching unreachable cells, leaving them at `INT_MAX` as required.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(M \cdot N)$ | Every cell enters the queue at most once and checks 4 neighbors. |
| **Space** | $O(M \cdot N)$ | Queue holds at most $M \cdot N$ coordinates. |

> **Interview Pattern:** Multi-Source Reverse BFS (`seed all targets into queue at dist = 0`). Standard technique whenever finding shortest distance to the *nearest* source among multiple targets.
