---
title: "01 Matrix – LeetCode 542 (Medium)"
order: 1910
difficulty: Medium
subsection: "Graph Fundamentals: BFS and DFS"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Apple, Uber]
leetcode: https://leetcode.com/problems/01-matrix/
---
# 01 Matrix – LeetCode 542 (Medium)

* **LeetCode Link:** [LeetCode 542 – 01 Matrix](https://leetcode.com/problems/01-matrix/)
* **Priority:** **P1 – Must Do** *(Essential interview pattern)*
* **Topic & Difficulty:** Multi-Source BFS / Grid Shortest Distance — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft, Apple, Uber

---

## 1. Topic Explanation: Multi-Source BFS (Thinking in Reverse)
If you start a separate BFS from every `1` cell to find its nearest `0`, worst-case time is $O((MN)^2)$ (which times out).

**Flip the perspective:** Instead of searching *from every `1` to a `0`*, start **one single Multi-Source BFS simultaneously from ALL `0` cells**!
* Initialize `dist[r][c] = 0` for every cell with `mat[r][c] == 0`, and push all of them into the queue at once.
* Set `dist[r][c] = -1` (unvisited) for every `1` cell.
* Expand layer by layer: layer 1 sets distance `1` for all `1`s adjacent to any `0`; layer 2 sets distance `2`; and so on.

---

## 2. Problem Explanation
Given an $m \times n$ binary matrix `mat`, return a matrix of the same size where each cell `(r, c)` contains the **distance of the nearest `0`** for `mat[r][c]`.

The distance between two adjacent cells (up, down, left, right) is `1`.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
mat = [[0,0,0],
       [0,1,0],
       [1,1,1]]
```
#### Step-by-Step Multi-Source BFS Dry Run
1. **Initialization (`dist = 0` for all zeros, `-1` for ones):**
   ```text
   dist = [[ 0,  0,  0],
           [ 0, -1,  0],
           [-1, -1, -1]]
   Queue = [(0,0), (0,1), (0,2), (1,0), (1,2)]
   ```
2. **Layer 1 (popping distance-0 cells):**
   * `(0,1)` updates `(1,1)` $\rightarrow$ `dist[1][1] = 1`, push `(1,1)`.
   * `(1,0)` updates `(2,0)` $\rightarrow$ `dist[2][0] = 1`, push `(2,0)`.
   * `(1,2)` updates `(2,2)` $\rightarrow$ `dist[2][2] = 1`, push `(2,2)`.
3. **Layer 2 (popping distance-1 cells):**
   * `(1,1)` updates `(2,1)` $\rightarrow$ `dist[2][1] = 2`, push `(2,1)`.
4. **Final `dist` Matrix:**
   ```text
   [[0, 0, 0],
    [0, 1, 0],
    [1, 2, 1]]
   ```

---

## 4. C++ Code Solutions

### Approach 1: Multi-Source BFS (Optimal & Most Intuitive)
```cpp
#include <vector>
#include <queue>
using namespace std;

class Solution {
public:
    vector<vector<int>> updateMatrix(vector<vector<int>>& mat) {
        int m = static_cast<int>(mat.size());
        int n = static_cast<int>(mat[0].size());

        vector<vector<int>> dist(m, vector<int>(n, -1));
        queue<pair<int, int>> q;

        for (int r = 0; r < m; ++r) {
            for (int c = 0; c < n; ++c) {
                if (mat[r][c] == 0) {
                    dist[r][c] = 0;
                    q.push({r, c});
                }
            }
        }

        int dr[4] = {-1, 1, 0, 0};
        int dc[4] = {0, 0, -1, 1};

        while (!q.empty()) {
            auto [r, c] = q.front();
            q.pop();

            for (int d = 0; d < 4; ++d) {
                int nr = r + dr[d];
                int nc = c + dc[d];

                if (nr >= 0 && nr < m && nc >= 0 && nc < n && dist[nr][nc] == -1) {
                    dist[nr][nc] = dist[r][c] + 1;
                    q.push({nr, nc});
                }
            }
        }

        return dist;
    }
};
```

### Approach 2: Two-Pass Dynamic Programming ($O(1)$ Extra Space)
```cpp
#include <vector>
#include <algorithm>
using namespace std;

class SolutionDP {
public:
    vector<vector<int>> updateMatrix(vector<vector<int>>& mat) {
        int m = static_cast<int>(mat.size());
        int n = static_cast<int>(mat[0].size());
        const int INF = m + n;
        vector<vector<int>> dist(m, vector<int>(n, INF));

        // Pass 1: Top-Left to Bottom-Right
        for (int r = 0; r < m; ++r) {
            for (int c = 0; c < n; ++c) {
                if (mat[r][c] == 0) {
                    dist[r][c] = 0;
                } else {
                    if (r > 0) dist[r][c] = min(dist[r][c], dist[r - 1][c] + 1);
                    if (c > 0) dist[r][c] = min(dist[r][c], dist[r][c - 1] + 1);
                }
            }
        }

        // Pass 2: Bottom-Right to Top-Left
        for (int r = m - 1; r >= 0; --r) {
            for (int c = n - 1; c >= 0; --c) {
                if (r + 1 < m) dist[r][c] = min(dist[r][c], dist[r + 1][c] + 1);
                if (c + 1 < n) dist[r][c] = min(dist[r][c], dist[r][c + 1] + 1);
            }
        }

        return dist;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **`dist(m, vector<int>(n, -1))`:** Uses `-1` as a sentinel for "unvisited `1` cell", eliminating the need for a separate `visited` boolean grid.
* **Enqueuing all `0`s upfront:** Because all `0`s start at distance `0` in the queue simultaneously, the BFS frontier expands radially outward from all zeros at the exact same pace.
* **`if (dist[nr][nc] == -1)`:** The first wave to reach `(nr, nc)` comes from its closest `0`, so `dist[nr][nc] = dist[r][c] + 1` is final and never needs to be updated again.

---

## 6. Key Intuition & Complexity

### Key Intuition
* Whenever a problem asks for the **distance to the nearest target among many targets**, push **all targets** into the BFS queue at `dist = 0` and run a single BFS.

### Complexity Analysis
* **Time Complexity:** $O(M \cdot N)$ — each cell enters the queue once and checks 4 neighbors.
* **Space Complexity:** $O(M \cdot N)$ for `dist` and the BFS queue.

---

## 7. Common Mistakes to Avoid
* **Running a separate BFS from every `1`:** Leads to $O((MN)^2)$ time and TLE on large matrices.
* **Initializing `dist` with `0` for `1`s:** Confuses unvisited `1`s with actual `0` cells.

---

## 8. Follow-Up Questions
1. **What if some cells are obstacles (`-1`) that paths cannot pass through?** Check `mat[nr][nc] != -1 && dist[nr][nc] == -1` in the BFS (note: the 2-pass DP trick breaks when walls exist, whereas Multi-Source BFS still works!).
2. **How does this compare to *Walls and Gates* (LeetCode 286) and *Map of Highest Peak* (LeetCode 1765)?** They are structurally identical Multi-Source BFS problems.
