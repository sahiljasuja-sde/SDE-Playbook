---
title: "Nearest Exit from Entrance in Maze – LeetCode 1926 (Medium)"
order: 1909
difficulty: Medium
subsection: "Graph Fundamentals: BFS and DFS"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Uber]
leetcode: https://leetcode.com/problems/nearest-exit-from-entrance-in-maze/
---
# Nearest Exit from Entrance in Maze – LeetCode 1926 (Medium)

* **LeetCode Link:** [LeetCode 1926 – Nearest Exit from Entrance in Maze](https://leetcode.com/problems/nearest-exit-from-entrance-in-maze/)
* **Priority:** **P1 – Must Do** *(Essential interview pattern)*
* **Topic & Difficulty:** BFS – Shortest Path on Grid — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft, Uber

---

## 1. Topic Explanation: Single-Source Shortest Path in an Unweighted Grid
A 2D maze of empty cells `'.'` and walls `'+'` is an **unweighted graph** where each empty cell connects to up to 4 orthogonal neighbors (`up, down, left, right`) with step cost `1`.

**BFS** starting at `entrance` visits cells in increasing order of step count (`0, 1, 2, ...`). Therefore, the **very first boundary empty cell** (`r == 0 || r == m - 1 || c == 0 || c == n - 1`) reached after leaving `entrance` is guaranteed to be the **nearest exit**.

---

## 2. Problem Explanation
You are given an $m \times n$ matrix `maze` (`'.'` = empty cell, `'+'` = wall) and `entrance = [entrance_row, entrance_col]`.

* In one step, you can move one cell up, down, left, or right into an empty cell `'.'`.
* An **exit** is any empty cell at the **border** of `maze`.
* **Important:** `entrance` **does not count** as an exit even if it lies on the border.
* Return the minimum number of steps to reach the nearest exit, or `-1` if no such path exists.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
maze = [["+","+",".","+"],
        [".",".",".","+"],
        ["+","+","+","."]]
entrance = [1, 2]
```
* Start at `(1, 2)` at `steps = 0` (mark visited by turning `maze[1][2] = '+'`).
* **Step 1:** Neighbors of `(1, 2)` are `(0, 2)` (`'.'`) and `(1, 1)` (`'.'`).
  * `(0, 2)` is on row `0` (border!) and is not `entrance` $\rightarrow$ immediately return **`1`**.

### Example 2 (Entrance on Border)
```text
maze = [["+","+","+"],
        [".",".","."],
        ["+","+","+"]]
entrance = [1, 0]
```
* `(1, 0)` is on the border, so we mark `maze[1][0] = '+'` at `steps = 0` and do **not** return `0`.
* Step 1 reaches `(1, 1)`; Step 2 reaches `(1, 2)` (border exit!) $\rightarrow$ return **`2`**.

---

## 4. C++ Code Solution

```cpp
#include <vector>
#include <queue>
using namespace std;

class Solution {
public:
    int nearestExit(vector<vector<char>>& maze, vector<int>& entrance) {
        int m = static_cast<int>(maze.size());
        int n = static_cast<int>(maze[0].size());

        int startR = entrance[0];
        int startC = entrance[1];

        queue<tuple<int, int, int>> q; // {row, col, steps}
        q.push({startR, startC, 0});
        maze[startR][startC] = '+'; // Mark entrance visited in-place

        int dr[4] = {-1, 1, 0, 0};
        int dc[4] = {0, 0, -1, 1};

        while (!q.empty()) {
            auto [r, c, steps] = q.front();
            q.pop();

            for (int d = 0; d < 4; ++d) {
                int nr = r + dr[d];
                int nc = c + dc[d];

                if (nr >= 0 && nr < m && nc >= 0 && nc < n && maze[nr][nc] == '.') {
                    // Check if (nr, nc) is on the border (cannot be entrance since entrance is '+')
                    if (nr == 0 || nr == m - 1 || nc == 0 || nc == n - 1) {
                        return steps + 1;
                    }
                    maze[nr][nc] = '+';
                    q.push({nr, nc, steps + 1});
                }
            }
        }

        return -1;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **`maze[startR][startC] = '+';`:** Marks the entrance visited immediately. Because we check exit status on newly discovered neighbors `(nr, nc)` *after* marking `entrance` as `'+'`, `entrance` can never accidentally trigger the exit condition at `steps = 0`.
* **Early return on border neighbor:** Checking `nr == 0 || nr == m - 1 || nc == 0 || nc == n - 1` right when discovering `(nr, nc)` returns `steps + 1` one level earlier than waiting until `(nr, nc)` is popped.
* **In-place visited marking (`maze[nr][nc] = '+'`):** Avoids allocating a separate $m \times n$ `visited` matrix, saving $O(MN)$ extra memory.

---

## 6. Key Intuition & Complexity

### Key Intuition
* Unweighted grid + minimum steps = **BFS**. Marking cells `'+'` upon insertion guarantees each cell is pushed at most once and the first border cell encountered has minimum distance.

### Complexity Analysis
* **Time Complexity:** $O(M \cdot N)$ — each grid cell is visited and processed at most once.
* **Space Complexity:** $O(M \cdot N)$ worst-case queue size (or $O(\min(M, N))$ typical frontier size) when modifying `maze` in-place.

---

## 7. Common Mistakes to Avoid
* **Counting `entrance` as an exit when `entrance` starts on the border:** Must exclude `entrance` from valid exits.
* **Using DFS instead of BFS:** DFS finds *some* path to an exit, not necessarily the *shortest* path.
* **Marking cells visited when popping instead of when pushing:** Causes TLE (Time Limit Exceeded) on open grids because cells are added to the queue multiple times.

---

## 8. Follow-Up Questions
1. **What if you are not allowed to mutate the input `maze`?** Maintain a separate `vector<vector<bool>> visited(m, vector<bool>(n, false))`.
2. **What if there are *multiple* starting people and you want the first person to exit?** Push all starting positions at `steps = 0` into the queue (Multi-Source BFS).
3. **What if the maze has portals or locked doors requiring keys?** Upgrade BFS state to `(r, c, keyMask)` (see *Shortest Path to Get All Keys* – LC 864).
