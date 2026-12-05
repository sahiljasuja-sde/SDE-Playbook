---
title: "Rotting Oranges (Grid Traversal & Multi-Source BFS) – LeetCode 994 (Medium)"
order: 2125
difficulty: Medium
subsection: "Matrix and Grid-Based Graph Problems"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Uber, Bloomberg, Apple]
leetcode: https://leetcode.com/problems/rotting-oranges/
---
# Rotting Oranges (Grid Traversal & Multi-Source BFS) – LeetCode 994 (Medium)

* **LeetCode Link:** [LeetCode 994 – Rotting Oranges](https://leetcode.com/problems/rotting-oranges/)
* **Priority:** **P1 – Must Do** *(Essential interview pattern)*
* **Topic & Difficulty:** Matrix Multi-Source BFS / Grid Wave Propagation — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft, Uber, Bloomberg, Apple

---

## 1. Topic Explanation: Grid Wave Propagation & In-Place State Transitions
*(Included in Section 3 to reinforce treating a 2D grid as a graph with simultaneous wave expansion from multiple sources.)*

In grid problems where a state (`2` = rotten) spreads 4-directionally every unit of time to adjacent target cells (`1` = fresh), each cell `(r, c)` is a node and a **level-by-level Multi-Source BFS** advances the wave by 1 minute per depth level.

---

## 2. Problem Explanation
Given an $m \times n$ `grid` containing `0` (empty), `1` (fresh orange), and `2` (rotten orange), every minute any fresh orange 4-directionally adjacent to a rotten orange becomes rotten. Return the **minimum number of minutes** until no fresh orange remains, or `-1` if impossible.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
grid = [[2,1,1],
        [1,1,0],
        [0,1,1]]
```
* Minute `0`: `(0,0)` is rotten (`fresh = 6`).
* Minute `1`: `(0,1)` and `(1,0)` rot (`fresh = 4`).
* Minute `2`: `(0,2)` and `(1,1)` rot (`fresh = 2`).
* Minute `3`: `(2,1)` rots (`fresh = 1`).
* Minute `4`: `(2,2)` rots (`fresh = 0`) $\rightarrow$ return **`4`**.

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
            int sz = static_cast<int>(q.size());
            ++minutes;

            for (int i = 0; i < sz; ++i) {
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

        return fresh == 0 ? minutes : -1;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **Seeding all `2`s:** Enqueues every initially rotten orange before starting minute `1`.
* **Level size snapshot (`int sz = q.size()`):** Ensures all oranges that rot during minute `t` are processed in that exact minute before advancing to `t + 1`.
* **`--fresh` & `grid[nr][nc] = 2`:** Marks each newly rotted orange immediately so it isn't re-enqueued in the same round.

---

## 6. Key Intuition & Complexity

### Key Intuition
* Level-order Multi-Source BFS naturally models synchronous 1-step grid spread across all active sources at once.

### Complexity Analysis
* **Time Complexity:** $O(M \cdot N)$ — each cell enters `q` at most once.
* **Space Complexity:** $O(M \cdot N)$ worst-case queue size.

---

## 7. Common Mistakes to Avoid
* **Incrementing `minutes` even when no new oranges rot on the final empty-frontier pop:** Guard with `fresh > 0` (or track a `rottedAny` flag per level).
* **Returning `-1` when `fresh` starts at `0`:** Return `0` immediately.

---

## 8. Follow-Up Questions
1. **How can you avoid mutating `grid`?** Keep a `vector<vector<bool>> visited(m, vector<bool>(n, false))` initialized to `true` for all initial `2`s.
