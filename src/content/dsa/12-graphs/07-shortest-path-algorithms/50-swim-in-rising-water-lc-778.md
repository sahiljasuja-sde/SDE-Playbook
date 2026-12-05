---
title: "Swim in Rising Water – LeetCode 778 (Hard)"
order: 2550
difficulty: Hard
subsection: "Shortest Path Algorithms"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Bloomberg]
leetcode: https://leetcode.com/problems/swim-in-rising-water/
---
# Swim in Rising Water – LeetCode 778 (Hard)

* **LeetCode Link:** [LeetCode 778 – Swim in Rising Water](https://leetcode.com/problems/swim-in-rising-water/)
* **Priority:** **P2 – Important** *(Common variation & deeper understanding)*
* **Topic & Difficulty:** Minimax Path on Grid (Dijkstra / Binary Search + BFS) — **Hard**
* **Companies:** Google, Amazon, Meta, Microsoft, Bloomberg

---

## 1. Topic Explanation: Minimum Time to Reach `(n-1, n-1)` via Minimax Dijkstra
At time `t`, a cell `(r, c)` is swimmable **if and only if** `grid[r][c] <= t`. Starting at `(0, 0)` at time `grid[0][0]`, moving from `(r, c)` to neighbor `(nr, nc)` requires the water level to be at least `max(timeSoFar, grid[nr][nc])`.

Thus, the minimum time required to reach `(n - 1, n - 1)` is the **minimum over all paths from `(0, 0)` to `(n - 1, n - 1)` of the maximum cell elevation `grid[r][c]` along the path**—another **minimax (bottleneck)** path solved cleanly by **Dijkstra's min-heap**!

---

## 2. Problem Explanation
You are given an `n x n` integer matrix `grid` where each value `grid[i][j]` represents the elevation at that point `(i, j)`.

The rain starts to fall. At time `t`, the depth of the water everywhere is `t`. You can swim from a square to another **4-directionally adjacent** square if and only if the elevation of both squares individually are at most `t`. You can swim infinite distances in zero time. Of course, you must stay within the boundaries of the grid during your swim.

Return the **least time** until you can reach the bottom right square `(n - 1, n - 1)` starting from the top left square `(0, 0)`.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
grid = [[0,2],
        [1,3]]
```
* At `t = 0`: only `(0, 0)` has elevation `<= 0`.
* At `t = 1`: `(0, 0) -> (1, 0)` has max elevation `max(0, 1) = 1`.
* At `t = 3`: `(1, 0) -> (1, 1)` reaches elevation `3` $\rightarrow$ minimum time = **`3`**.

---

## 4. C++ Code Solution

```cpp
#include <vector>
#include <queue>
#include <algorithm>
using namespace std;

class Solution {
public:
    int swimInWater(vector<vector<int>>& grid) {
        int n = static_cast<int>(grid.size());
        using State = tuple<int, int, int>; // {maxElevationSoFar, r, c}

        vector<vector<bool>> visited(n, vector<bool>(n, false));
        priority_queue<State, vector<State>, greater<State>> pq;

        pq.push({grid[0][0], 0, 0});
        visited[0][0] = true;

        int dr[4] = {-1, 1, 0, 0};
        int dc[4] = {0, 0, -1, 1};

        while (!pq.empty()) {
            auto [curMax, r, c] = pq.top();
            pq.pop();

            if (r == n - 1 && c == n - 1) {
                return curMax;
            }

            for (int d = 0; d < 4; ++d) {
                int nr = r + dr[d];
                int nc = c + dc[d];
                if (nr >= 0 && nr < n && nc >= 0 && nc < n && !visited[nr][nc]) {
                    visited[nr][nc] = true;
                    pq.push({max(curMax, grid[nr][nc]), nr, nc});
                }
            }
        }

        return -1;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **`pq.push({grid[0][0], 0, 0});`:** Even if `grid[0][0] > 0`, water must rise to at least `grid[0][0]` before you can even start at `(0, 0)`.
* **`max(curMax, grid[nr][nc])`:** Represents the water level required to traverse `(r, c) -> (nr, nc)` having already passed through cells of peak elevation `curMax`.
* **Why marking `visited` when pushing works for minimax Dijkstra:** Any later path reaching `(nr, nc)` can only come from a popped state with `nextCurMax >= curMax`, so `max(nextCurMax, grid[nr][nc])` cannot improve on the first arrival's bottleneck value.

---

## 6. Key Intuition & Complexity

### Key Intuition
* Using a min-heap keyed by **maximum elevation seen so far** finds the path with the smallest bottleneck height to `(n - 1, n - 1)`.

### Complexity Analysis
* **Time Complexity:** $O(n^2 \log n)$ — each of the $n^2$ cells is pushed and popped once in the min-heap.
* **Space Complexity:** $O(n^2)$ for `visited` and the priority queue.

---

## 7. Common Mistakes to Avoid
* **Initializing starting time to `0` instead of `grid[0][0]`:** If `grid[0][0] == 3`, you cannot stand at `(0, 0)` until time `3`.
* **Summing elevations instead of taking `max`:** Path swim time depends on peak elevation along the path, not the sum of heights.

---

## 8. Follow-Up Questions
1. **How can Binary Search + BFS solve this in $O(n^2 \log(n^2))$?** Binary search time `t` over `[grid[0][0], n*n - 1]`; for a fixed `t`, run BFS allowing only cells with `grid[r][c] <= t` and test if `(n - 1, n - 1)` is reachable.
