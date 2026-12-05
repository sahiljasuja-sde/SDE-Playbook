---
title: "Rotting Oranges – LeetCode 994 (Medium)"
order: 1911
difficulty: Medium
subsection: "Graph Fundamentals: BFS and DFS"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Uber, Bloomberg, Apple]
leetcode: https://leetcode.com/problems/rotting-oranges/
---
# Rotting Oranges – LeetCode 994 (Medium)

* **LeetCode Link:** [LeetCode 994 – Rotting Oranges](https://leetcode.com/problems/rotting-oranges/)
* **Priority:** **P1 – Must Do** *(Essential interview pattern)*
* **Topic & Difficulty:** Multi-Source BFS / Level-by-Level Grid Simulation — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft, Uber, Bloomberg, Apple

---

## 1. Topic Explanation: Level-by-Level Multi-Source BFS
Multiple rotten oranges (`2`) spread rot simultaneously every minute to 4-directionally adjacent fresh oranges (`1`).

Because rot spreads **in parallel from every rotten orange** at 1 cell per minute, **Multi-Source BFS** simulates time naturally:
* At `minutes = 0`, enqueue all initially rotten oranges (`grid[r][c] == 2`) and count total `fresh` oranges.
* Process the queue **level by level** (`int sz = q.size()`): each full level where at least one fresh orange rots advances `minutes` by `1` (and decrements `fresh`).
* At the end, if `fresh == 0`, return `minutes`; otherwise some fresh orange was isolated by empty cells (`0`), so return `-1`.

---

## 2. Problem Explanation
You are given an $m \times n$ grid where each cell has one of three values:
* `0`: empty cell
* `1`: fresh orange
* `2`: rotten orange

Every minute, any fresh orange that is 4-directionally adjacent to a rotten orange becomes rotten. Return the **minimum number of minutes** that must elapse until no cell has a fresh orange. If this is impossible, return `-1`.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
grid = [[2,1,1],
        [1,1,0],
        [0,1,1]]
```
* **Init (`t = 0`):** `fresh = 6`, queue `= [(0, 0)]`.
* **Minute 1:** `(0, 0)` rots `(0, 1)` and `(1, 0)` $\rightarrow$ `fresh = 4`, queue `= [(0, 1), (1, 0)]`.
* **Minute 2:** `(0, 1)` rots `(0, 2)` and `(1, 1)`; `(1, 0)` sees `(1, 1)` already rotten $\rightarrow$ `fresh = 2`, queue `= [(0, 2), (1, 1)]`.
* **Minute 3:** `(1, 1)` rots `(2, 1)` $\rightarrow$ `fresh = 1`, queue `= [(2, 1)]`.
* **Minute 4:** `(2, 1)` rots `(2, 2)` $\rightarrow$ `fresh = 0`, queue `= [(2, 2)]`.
* Loop finishes with `fresh == 0` $\rightarrow$ return **`4`**.

### Example 2 (Isolated Fresh Orange)
```text
grid = [[2,1,1],
        [0,1,1],
        [1,0,1]]
```
* Bottom-left `(2, 0)` is surrounded by `0`s and borders, so `fresh` stays `1` after BFS finishes $\rightarrow$ return **`-1`**.

---

## 4. C++ Code Solution

```cpp
#include <vector>
#include <queue>
using namespace std;

class Solution {
public:
    int orangesRotting(vector<vector<int>>& grid) {
        int m = static_cast<int>(grid.size());
        int n = static_cast<int>(grid[0].size());

        queue<pair<int, int>> q;
        int fresh = 0;

        for (int r = 0; r < m; ++r) {
            for (int c = 0; c < n; ++c) {
                if (grid[r][c] == 2) {
                    q.push({r, c});
                } else if (grid[r][c] == 1) {
                    ++fresh;
                }
            }
        }

        if (fresh == 0) return 0;

        int minutes = 0;
        int dr[4] = {-1, 1, 0, 0};
        int dc[4] = {0, 0, -1, 1};

        while (!q.empty() && fresh > 0) {
            int levelSize = static_cast<int>(q.size());
            ++minutes;

            for (int i = 0; i < levelSize; ++i) {
                auto [r, c] = q.front();
                q.pop();

                for (int d = 0; d < 4; ++d) {
                    int nr = r + dr[d];
                    int nc = c + dc[d];

                    if (nr >= 0 && nr < m && nc >= 0 && nc < n && grid[nr][nc] == 1) {
                        grid[nr][nc] = 2;
                        --fresh;
                        q.push({nr, nc});
                    }
                }
            }
        }

        return (fresh == 0) ? minutes : -1;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **`if (fresh == 0) return 0;`:** Cleanly handles grids with no fresh oranges at all (e.g., `[[0, 2]]` or `[[0]]`), where `0` minutes are needed.
* **`while (!q.empty() && fresh > 0)`:** Stops immediately once the last fresh orange rots, avoiding an extra empty queue layer that would otherwise overcount `minutes` by `1`.
* **`grid[nr][nc] = 2; --fresh; q.push({nr, nc});`:** Mutating `1` to `2` immediately upon discovery marks the cell visited so no other rotten orange in the same minute enqueues it twice.

---

## 6. Key Intuition & Complexity

### Key Intuition
* Tracking `fresh` count alongside level-by-level Multi-Source BFS solves both **exact elapsed time** (stopping the instant `fresh == 0`) and **impossibility detection** (`fresh > 0` when the queue empties).

### Complexity Analysis
* **Time Complexity:** $O(M \cdot N)$ — initial scan takes $O(MN)$, and each cell enters the queue at most once.
* **Space Complexity:** $O(M \cdot N)$ worst-case queue size.

---

## 7. Common Mistakes to Avoid
* **Off-by-one minute count:** Incrementing `minutes` after popping the final leaf layer of already-rotten oranges returns `ans + 1` unless you check `fresh > 0` or `rottedThisRound`.
* **Forgetting `fresh == 0` initially:** Returning `-1` instead of `0` when there were never any fresh oranges.
* **Processing one rotten orange completely before the next:** Breaks parallel spread timing.

---

## 8. Follow-Up Questions
1. **What if different orange connections take different amounts of time to spread rot?** Replace the plain FIFO queue with a min-heap (Dijkstra's algorithm) ordered by `timeToRot`.
2. **What if a fresh orange requires at least `2` adjacent rotten neighbors to rot?** Track `rottenNeighbors[r][c]` and push `(r, c)` into the BFS queue only when `rottenNeighbors[r][c] == 2` (similar to Kahn's algorithm / topological peeling).
