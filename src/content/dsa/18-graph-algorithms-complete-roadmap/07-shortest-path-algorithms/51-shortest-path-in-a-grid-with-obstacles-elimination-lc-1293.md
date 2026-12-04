---
title: "Shortest Path in a Grid with Obstacles Elimination – LeetCode 1293 (Hard)"
order: 2551
difficulty: Hard
subsection: "Shortest Path Algorithms"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Uber, DoorDash]
leetcode: https://leetcode.com/problems/shortest-path-in-a-grid-with-obstacles-elimination/
---
# Shortest Path in a Grid with Obstacles Elimination – LeetCode 1293 (Hard)

* **LeetCode Link:** [LeetCode 1293 – Shortest Path in a Grid with Obstacles Elimination](https://leetcode.com/problems/shortest-path-in-a-grid-with-obstacles-elimination/)
* **Priority:** **P2 – Important** *(Common variation & deeper understanding)*
* **Topic & Difficulty:** State-Space BFS with Remaining Elimination Budget `(r, c, remK)` — **Hard**
* **Companies:** Google, Amazon, Meta, Microsoft, Uber, DoorDash

---

## 1. Topic Explanation: State-Space BFS with Remaining Resource `remK`
You can move 4-directionally in `1` step per move, and you may **eliminate at most `k` obstacles (`1`s)**.

Reaching `(r, c)` with **more remaining obstacle eliminations (`remK`)** is strictly better than reaching `(r, c)` with **fewer** remaining eliminations! Therefore, a state is **`(r, c, remK)`**, and we track `maxRemK[r][c]` (the highest remaining `k` with which `(r, c)` has ever been visited):
* If `(nr, nc)` has `grid[nr][nc] == 0`, next remaining quota is `nextK = remK`.
* If `(nr, nc)` has `grid[nr][nc] == 1`, we can enter **only if `remK > 0`**, with next remaining quota `nextK = remK - 1`.
* Only push `(nr, nc, nextK)` if `nextK > maxRemK[nr][nc]` (updating `maxRemK[nr][nc] = nextK`)!

---

## 2. Problem Explanation
You are given an `m x n` integer matrix `grid` where each cell is either `0` (empty) or `1` (obstacle). You can move up, down, left, or right from and to an empty cell in **one** step.

Return the **minimum number of steps** to walk from the upper left corner `(0, 0)` to the lower right corner `(m - 1, n - 1)` given that you can eliminate **at most `k` obstacles**. If it is not possible to find such walk return `-1`.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
grid = [[0,0,0],
        [1,1,0],
        [0,0,0],
        [0,1,1],
        [0,0,0]], k = 1
```
* Without eliminating any obstacle (`k = 0`), going around row 1/3 takes more steps or is blocked; with `k = 1`, eliminating `(1, 1)` or `(3, 1)` gives shortest path of **`6`** steps.

---

## 4. C++ Code Solution

```cpp
#include <vector>
#include <queue>
#include <algorithm>
using namespace std;

class Solution {
public:
    int shortestPath(vector<vector<int>>& grid, int k) {
        int m = static_cast<int>(grid.size());
        int n = static_cast<int>(grid[0].size());

        if (m == 1 && n == 1) return 0;

        // Manhattan lower-bound optimization: if k >= m + n - 3, we can walk straight along an edge
        if (k >= m + n - 3) {
            return m + n - 2;
        }

        // maxRemK[r][c] = maximum remaining obstacle eliminations seen at (r, c)
        vector<vector<int>> maxRemK(m, vector<int>(n, -1));

        // {r, c, remK, steps}
        queue<tuple<int, int, int, int>> q;
        maxRemK[0][0] = k;
        q.push({0, 0, k, 0});

        int dr[4] = {-1, 1, 0, 0};
        int dc[4] = {0, 0, -1, 1};

        while (!q.empty()) {
            auto [r, c, remK, steps] = q.front();
            q.pop();

            for (int d = 0; d < 4; ++d) {
                int nr = r + dr[d];
                int nc = c + dc[d];
                if (nr < 0 || nr >= m || nc < 0 || nc >= n) continue;

                int nextK = remK - grid[nr][nc]; // Subtracts 1 if obstacle (1), 0 if empty (0)
                if (nextK < 0) continue;

                if (nr == m - 1 && nc == n - 1) {
                    return steps + 1;
                }

                if (nextK > maxRemK[nr][nc]) {
                    maxRemK[nr][nc] = nextK;
                    q.push({nr, nc, nextK, steps + 1});
                }
            }
        }

        return -1;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **`if (k >= m + n - 3) return m + n - 2;`:** The shortest possible Manhattan distance from `(0, 0)` to `(m - 1, n - 1)` is `(m - 1) + (n - 1) = m + n - 2` steps, which visits at most `m + n - 3` interior cells—so if `k >= m + n - 3`, we can blast straight through every obstacle on a shortest path.
* **`int nextK = remK - grid[nr][nc];`:** Cleanly deducts `1` when stepping into an obstacle (`1`) and `0` when stepping onto an empty cell (`0`).
* **`if (nextK > maxRemK[nr][nc])`:** Prunes states that reach `(nr, nc)` with no more remaining eliminations than an earlier visit already achieved.

---

## 6. Key Intuition & Complexity

### Key Intuition
* Standard BFS finds minimum steps, while pruning by `nextK > maxRemK[nr][nc]` ensures we never waste queue expansions on strictly dominated remaining-elimination counts.

### Complexity Analysis
* **Time Complexity:** $O(M \cdot N \cdot \min(K, M + N))$ — each cell `(r, c)` has `maxRemK[r][c]` improved at most `K + 1` times.
* **Space Complexity:** $O(M \cdot N)$ for `maxRemK` and the BFS queue.

---

## 7. Common Mistakes to Avoid
* **Using a plain `visited[m][n]` boolean:** A path that reaches `(r, c)` with `remK = 0` might fail later, whereas another path reaching `(r, c)` with `remK = 1` might succeed.
* **Forgetting `m == 1 && n == 1`:** Returns `0` steps when already at `(0, 0) == (m - 1, n - 1)`.

---

## 8. Follow-Up Questions
1. **Why is `maxRemK[m][n]` better memory-wise than a `visited[m][n][k + 1]` 3D boolean array?** Because arriving at `(r, c)` with `nextK = 3` already dominates arriving with `0, 1, 2` eliminations left, shrinking space from $O(MNK)$ to $O(MN)$.
