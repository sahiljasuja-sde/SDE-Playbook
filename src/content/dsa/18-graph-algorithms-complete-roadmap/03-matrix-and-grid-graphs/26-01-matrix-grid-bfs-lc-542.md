---
title: "01 Matrix (Grid Traversal & Multi-Source BFS) – LeetCode 542 (Medium)"
order: 2126
difficulty: Medium
subsection: "Matrix and Grid-Based Graph Problems"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Apple, Uber]
leetcode: https://leetcode.com/problems/01-matrix/
---
# 01 Matrix (Grid Traversal & Multi-Source BFS) – LeetCode 542 (Medium)

* **LeetCode Link:** [LeetCode 542 – 01 Matrix](https://leetcode.com/problems/01-matrix/)
* **Priority:** **P1 – Must Do** *(Essential interview pattern)*
* **Topic & Difficulty:** Matrix Multi-Source BFS / Shortest Grid Distance — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft, Apple, Uber

---

## 1. Topic Explanation: Distance Propagation on a 2D Matrix
*(Included in Section 3 to reinforce computing shortest grid distances from a set of source cells via Multi-Source BFS.)*

Every `0` cell has distance `0` to itself. Pushing all `0` cells into a BFS queue with `dist[r][c] = 0` expands outward 4-directionally across `1` cells (`dist[nr][nc] = dist[r][c] + 1`), guaranteeing every `1` cell receives its exact Manhattan/4-neighbor shortest distance to the closest `0`.

---

## 2. Problem Explanation
Given an $m \times n$ binary matrix `mat`, return a matrix of the same dimensions where each entry `(r, c)` gives the distance to the **nearest `0`** (moving 4-directionally one step at a time).

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
mat = [[0,0,0],
       [0,1,0],
       [0,0,0]]
```
* Every `1` (here `(1,1)`) is adjacent to at least one `0`, so all distances are `0` except `dist[1][1] = 1` $\rightarrow$ `[[0,0,0],[0,1,0],[0,0,0]]`.

---

## 4. C++ Code Solution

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

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **`dist[r][c] = -1` for unvisited `1`s:** Acts as both unvisited marker and placeholder before distance assignment.
* **`dist[nr][nc] = dist[r][c] + 1;`:** Assigns shortest distance when a `1` cell is reached for the first time.

---

## 6. Key Intuition & Complexity

### Key Intuition
* Multi-source BFS from all `0`s simultaneously computes shortest grid distances in linear time $O(M \cdot N)$.

### Complexity Analysis
* **Time Complexity:** $O(M \cdot N)$ — each cell is pushed and popped once.
* **Space Complexity:** $O(M \cdot N)$ for `dist` and `q`.

---

## 7. Common Mistakes to Avoid
* **Running separate single-source BFS from each `1`:** Inefficient $O((MN)^2)$ worst-case behavior.
* **Forgetting bounds checks on `nr` and `nc`:** Causes out-of-bounds reads.

---

## 8. Follow-Up Questions
1. **What if we want the *maximum* distance of any cell to a `0`?** Track `maxDist = max(maxDist, dist[nr][nc])` as cells are updated.
