---
title: "Shortest Bridge – LeetCode 934 (Medium)"
order: 2013
difficulty: Medium
subsection: "BFS: Shortest Path and Level-Based Traversal"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Bloomberg]
leetcode: https://leetcode.com/problems/shortest-bridge/
---
# Shortest Bridge – LeetCode 934 (Medium)

* **LeetCode Link:** [LeetCode 934 – Shortest Bridge](https://leetcode.com/problems/shortest-bridge/)
* **Priority:** **P2 – Important** *(Common variation & deeper understanding)*
* **Topic & Difficulty:** Two-Phase Graph Search (DFS Component Discovery + Multi-Source BFS) — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft, Bloomberg

---

## 1. Topic Explanation: Combining DFS and Multi-Source BFS
There are **exactly two** islands (connected components of `1`s) separated by water (`0`s). Flipping `0`s to `1`s to connect them is equivalent to finding the **shortest water bridge** between Island A and Island B.

Instead of running BFS from every cell of both islands separately, use the **DFS + Multi-Source BFS** pattern:
1. **Phase 1 (DFS):** Find the first `1`, run DFS to mark all cells of **Island 1** (e.g., as `2` or in `visited`), and push every cell of Island 1 into the BFS queue `q`.
2. **Phase 2 (Multi-Source BFS):** Expand outward from all cells of Island 1 simultaneously across `0`s (`water`). The **very first `1` cell** encountered belongs to **Island 2**, and the number of water cells crossed before hitting it is the minimum number of flips!

---

## 2. Problem Explanation
You are given an $n \times n$ binary matrix `grid` where `1` represents land and `0` represents water.

An **island** is a 4-directionally connected group of `1`s not connected to any other `1`s. There are **two islands** in `grid`. You may change `0`s to `1`s to connect the two islands together to form one connected island.

Return the **smallest number of `0`s** that must be flipped.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
grid = [[0, 1],
        [1, 0]]
```
* Island 1: `(0, 1)` (size 1). Island 2: `(1, 0)` (size 1).
* Flip `(0, 0)` from `0` to `1` $\rightarrow$ connects `(0, 1) - (0, 0) - (1, 0)` using **`1`** flip.

### Example 2
```text
grid = [[0, 1, 0],
        [0, 0, 0],
        [0, 0, 1]]
```
* Start BFS from Island 1 (`(0, 1)`):
  * Flip 1: reaches `(0, 0)` or `(1, 1)` (water).
  * Flip 2: from `(1, 1)` reaches `(2, 1)` or `(1, 2)` (water), which touches Island 2 at `(2, 2)` after **`2`** flips.

---

## 4. C++ Code Solution

```cpp
#include <vector>
#include <queue>
using namespace std;

class Solution {
public:
    int dr[4] = {-1, 1, 0, 0};
    int dc[4] = {0, 0, -1, 1};

    void dfsCollectIsland(int r, int c, vector<vector<int>>& grid, queue<pair<int, int>>& q) {
        int n = static_cast<int>(grid.size());
        grid[r][c] = 2; // Mark part of first island
        q.push({r, c});

        for (int d = 0; d < 4; ++d) {
            int nr = r + dr[d];
            int nc = c + dc[d];
            if (nr >= 0 && nr < n && nc >= 0 && nc < n && grid[nr][nc] == 1) {
                dfsCollectIsland(nr, nc, grid, q);
            }
        }
    }

    int shortestBridge(vector<vector<int>>& grid) {
        int n = static_cast<int>(grid.size());
        queue<pair<int, int>> q;
        bool found = false;

        for (int r = 0; r < n && !found; ++r) {
            for (int c = 0; c < n && !found; ++c) {
                if (grid[r][c] == 1) {
                    dfsCollectIsland(r, c, grid, q);
                    found = true;
                }
            }
        }

        int flips = 0;
        while (!q.empty()) {
            int sz = static_cast<int>(q.size());
            for (int i = 0; i < sz; ++i) {
                auto [r, c] = q.front();
                q.pop();

                for (int d = 0; d < 4; ++d) {
                    int nr = r + dr[d];
                    int nc = c + dc[d];
                    if (nr < 0 || nr >= n || nc < 0 || nc >= n) continue;

                    if (grid[nr][nc] == 1) {
                        return flips; // Reached second island!
                    }
                    if (grid[nr][nc] == 0) {
                        grid[nr][nc] = 2; // Mark water visited so it's not re-enqueued
                        q.push({nr, nc});
                    }
                }
            }
            ++flips;
        }

        return -1;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **DFS marks first island as `2` and seeds `q`:** Every cell of Island 1 starts at distance `0` (`flips = 0`) in the queue.
* **Level-by-level BFS (`flips`):** During round `flips = 0`, we look at water cells adjacent to Island 1 (`1` flip needed to reach those water cells). If a neighbor is already `1` (meaning Island 1 and Island 2 were already touching!), we immediately return `0`.
* **Marking water as `2`:** Prevents multiple frontier water cells from pushing the same water cell into `q` repeatedly.

---

## 6. Key Intuition & Complexity

### Key Intuition
* Finding the shortest path between **two sets of nodes** (`Island 1` and `Island 2`) is cleanly solved by seeding Multi-Source BFS with all nodes of `Island 1` and stopping the instant any node of `Island 2` is touched.

### Complexity Analysis
* **Time Complexity:** $O(n^2)$ — DFS visits each cell of Island 1 once, and BFS visits each remaining cell at most once.
* **Space Complexity:** $O(n^2)$ worst-case queue and recursion stack depth.

---

## 7. Common Mistakes to Avoid
* **Not breaking out of both outer loops after finding the first island:** If you don't stop after the first `1`, DFS would also absorb the second island!
* **Incrementing `flips` before checking `grid[nr][nc] == 1`:** Off-by-one error on bridge length.

---

## 8. Follow-Up Questions
1. **What if there are $k > 2$ islands and you want the minimum flips to connect all of them?** That generalizes to **Steiner Tree on a Grid** or running BFS from each island to find pairwise distances and running Prim's/Kruskal's MST on the $k$ islands.
