---
title: "Minimum Cost to Make at Least One Valid Path in a Grid – LeetCode 1368 (Hard)"
order: 2549
difficulty: Hard
subsection: "Shortest Path Algorithms"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, ByteDance]
leetcode: https://leetcode.com/problems/minimum-cost-to-make-at-least-one-valid-path-in-a-grid/
---
# Minimum Cost to Make at Least One Valid Path in a Grid – LeetCode 1368 (Hard)

* **LeetCode Link:** [LeetCode 1368 – Minimum Cost to Make at Least One Valid Path in a Grid](https://leetcode.com/problems/minimum-cost-to-make-at-least-one-valid-path-in-a-grid/)
* **Priority:** **P2 – Important** *(Common variation & deeper understanding)*
* **Topic & Difficulty:** 0-1 BFS (`deque`) on Weighted Grid — **Hard**
* **Companies:** Google, Amazon, Meta, Microsoft, ByteDance

---

## 1. Topic Explanation: 0-1 BFS with a Double-Ended Queue (`deque`)
Each cell `(r, c)` has a sign `grid[r][c]` in `1..4` indicating a free direction:
* `1`: right `(0, +1)`
* `2`: left `(0, -1)`
* `3`: down `(+1, 0)`
* `4`: up `(-1, 0)`

Moving from `(r, c)` to neighbor `(nr, nc)` in direction `dir` (`1..4`):
* **Costs `0`** if `dir == grid[r][c]` (following the existing sign).
* **Costs `1`** if `dir != grid[r][c]` (changing/modifying the sign).

Because edge weights are **only `0` or `1`**, **0-1 BFS** uses a `std::deque`:
* If `newCost < cost[nr][nc]`: set `cost[nr][nc] = newCost`; push to **front** (`push_front`) if `edgeWeight == 0`, or to **back** (`push_back`) if `edgeWeight == 1`. This keeps the deque sorted by cost in **$O(M \cdot N)$** time without a priority queue!

---

## 2. Problem Explanation
Given an `m x n` `grid`. Each cell of the `grid` has a sign pointing to the next cell you should visit if you are currently in this cell. The sign of `grid[r][c]` can be:
* `1` which means go to the cell to the right (`(r, c + 1)`).
* `2` which means go to the cell to the left (`(r, c - 1)`).
* `3` which means go to the lower cell (`(r + 1, c)`).
* `4` which means go to the upper cell (`(r - 1, c)`).

Notice there could be some invalid signs on the cells of the `grid` that point outside the `grid` or point into already visited cells. You will initially start at the upper left cell `(0, 0)`. A **valid path** in the grid is a path starting from `(0, 0)` and ending at `(m - 1, n - 1)` following the signs on the grid. The valid path **does not have to be the shortest**.

You can modify the sign on a cell with `cost = 1` (**you can modify the sign on a cell one time only**—i.e., each step you make can pay `0` or `1` to set the direction from `(r, c)` to `(nr, nc)`). Return the **minimum cost** to make the grid have at least one valid path from `(0, 0)` to `(m - 1, n - 1)`.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
grid = [[1,1,1,1],
        [2,2,2,2],
        [1,1,1,1],
        [2,2,2,2]]
```
* Row `0` points right (`1`), Row `1` points left (`2`), Row `2` points right (`1`), Row `3` points left (`2`).
* To go down from `(0, 3)` to `(1, 3)` costs `1`, then left across row `1` to `(1, 0)` costs `0`, then down to `(2, 0)` costs `1`, then right across row `2` to `(2, 3)` costs `0`, then down to `(3, 3)` costs `1` $\rightarrow$ total cost = **`3`**.

---

## 4. C++ Code Solution

```cpp
#include <vector>
#include <deque>
using namespace std;

class Solution {
public:
    int minCost(vector<vector<int>>& grid) {
        int m = static_cast<int>(grid.size());
        int n = static_cast<int>(grid[0].size());

        // Direction index 1..4: 1=right, 2=left, 3=down, 4=up
        int dr[5] = {0,  0,  0, 1, -1};
        int dc[5] = {0,  1, -1, 0,  0};

        const int INF = 1e9;
        vector<vector<int>> cost(m, vector<int>(n, INF));
        cost[0][0] = 0;

        deque<pair<int, int>> dq;
        dq.push_front({0, 0});

        while (!dq.empty()) {
            auto [r, c] = dq.front();
            dq.pop_front();

            for (int dir = 1; dir <= 4; ++dir) {
                int nr = r + dr[dir];
                int nc = c + dc[dir];
                if (nr < 0 || nr >= m || nc < 0 || nc >= n) continue;

                int edgeCost = (grid[r][c] == dir) ? 0 : 1;
                if (cost[r][c] + edgeCost < cost[nr][nc]) {
                    cost[nr][nc] = cost[r][c] + edgeCost;
                    if (edgeCost == 0) {
                        dq.push_front({nr, nc});
                    } else {
                        dq.push_back({nr, nc});
                    }
                }
            }
        }

        return cost[m - 1][n - 1];
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **`edgeCost = (grid[r][c] == dir) ? 0 : 1;`:** Following the cell's sign costs `0`; choosing any other direction costs `1`.
* **`push_front` vs `push_back`:** Zero-cost transitions go to the front of the deque so lower-cost states are always popped before higher-cost ones.

---

## 6. Key Intuition & Complexity

### Key Intuition
* Because every grid transition has weight `0` or `1`, **0-1 BFS** computes exact minimum path cost in linear $O(M \cdot N)$ time.

### Complexity Analysis
* **Time Complexity:** $O(M \cdot N)$ — each cell is pushed at most twice (once via `push_back` and once via `push_front` if improved) and checks 4 neighbors.
* **Space Complexity:** $O(M \cdot N)$ for `cost` and `dq`.

---

## 7. Common Mistakes to Avoid
* **Using a plain FIFO queue (`push_back` for both `0` and `1`):** Violates shortest-path order when a `0`-cost edge is discovered after a `1`-cost edge.
* **Mismatching direction numbers `1..4`:** Double check `1 = right`, `2 = left`, `3 = down`, `4 = up`.

---

## 8. Follow-Up Questions
1. **Why is 0-1 BFS faster than standard Dijkstra here?** It avoids $\log(MN)$ heap operations, running in strictly linear $O(MN)$ time.
