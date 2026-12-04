---
title: "Pacific Atlantic Water Flow – LeetCode 417 (Medium)"
order: 2124
difficulty: Medium
subsection: "Matrix and Grid-Based Graph Problems"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Apple, Bloomberg, Uber]
leetcode: https://leetcode.com/problems/pacific-atlantic-water-flow/
---
# Pacific Atlantic Water Flow – LeetCode 417 (Medium)

* **LeetCode Link:** [LeetCode 417 – Pacific Atlantic Water Flow](https://leetcode.com/problems/pacific-atlantic-water-flow/)
* **Priority:** **P1 – Must Do** *(Essential interview pattern)*
* **Topic & Difficulty:** Reverse Multi-Source Traversal on Grid (BFS / DFS) — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft, Apple, Bloomberg, Uber

---

## 1. Topic Explanation: Reverse Flow (Uphill/Equal-Height Traversal from Oceans)
Rainwater flows from a higher or equal elevation cell `(r, c)` to a 4-directionally adjacent cell `(nr, nc)` **if and only if**:
`heights[nr][nc] <= heights[r][c]`.

* **Pacific Ocean** borders the **top edge** (`r == 0`) and **left edge** (`c == 0`).
* **Atlantic Ocean** borders the **bottom edge** (`r == m - 1`) and **right edge** (`c == n - 1`).

Running forward simulation from every cell would be expensive, so we **reverse the flow direction**:
* Water flows *downhill/flat* (`next <= curr`) from land to ocean, which means **reverse reachability from an ocean** moves to adjacent cells with **`heights[nr][nc] >= heights[r][c]`** (non-decreasing height).
* Run BFS or DFS starting from all **Pacific** border cells to mark `canReachPacific[r][c]`.
* Run BFS or DFS starting from all **Atlantic** border cells to mark `canReachAtlantic[r][c]`.
* Every cell `(r, c)` where **both** `canReachPacific[r][c]` and `canReachAtlantic[r][c]` are `true` is included in the answer.

---

## 2. Problem Explanation
There is an $m \times n$ rectangular island that borders both the **Pacific Ocean** and **Atlantic Ocean**. The Pacific Ocean touches the island's left and top edges, and the Atlantic Ocean touches the island's right and bottom edges.

The island is partitioned into a grid of square cells with height `heights[r][c]`. Rain water can flow to neighboring cells (**north, south, east, west**) if and only if the neighboring cell's height is **less than or equal to** the current cell's height. Water can flow from any cell adjacent to an ocean into the ocean.

Return a 2D list of grid coordinates `[r, c]` where rain water can flow to **both** the Pacific and Atlantic oceans.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
heights = [[1,2,2,3,5],
           [3,2,3,4,4],
           [2,4,5,3,1],
           [6,7,1,4,5],
           [5,1,1,2,4]]
```
* **Pacific sources:** Row `0` (`(0,0)..(0,4)`) and Col `0` (`(0,0)..(4,0)`). Moving to neighbors with `heights[nr][nc] >= heights[r][c]` reaches interior ridges like `(1,3)`, `(1,4)`, `(2,2)`, `(3,0)`, `(3,1)`.
* **Atlantic sources:** Row `m-1` (`(4,0)..(4,4)`) and Col `n-1` (`(0,4)..(4,4)`). Moving to neighbors with `heights[nr][nc] >= heights[r][c]` reaches `(1,3)`, `(1,4)`, `(2,2)`, `(3,0)`, `(3,1)`, `(4,3)`, `(4,4)`.
* **Intersection:** `[[0,4],[1,3],[1,4],[2,2],[3,0],[3,1],[4,0]]`.

---

## 4. C++ Code Solutions

### Approach 1: Multi-Source BFS From Both Oceans
```cpp
#include <vector>
#include <queue>
using namespace std;

class Solution {
public:
    void bfsOcean(const vector<vector<int>>& heights,
                  queue<pair<int, int>>& q,
                  vector<vector<bool>>& reachable) {
        int m = static_cast<int>(heights.size());
        int n = static_cast<int>(heights[0].size());

        int dr[4] = {-1, 1, 0, 0};
        int dc[4] = {0, 0, -1, 1};

        while (!q.empty()) {
            auto [r, c] = q.front();
            q.pop();

            for (int d = 0; d < 4; ++d) {
                int nr = r + dr[d];
                int nc = c + dc[d];
                if (nr >= 0 && nr < m && nc >= 0 && nc < n &&
                    !reachable[nr][nc] && heights[nr][nc] >= heights[r][c]) {
                    reachable[nr][nc] = true;
                    q.push({nr, nc});
                }
            }
        }
    }

    vector<vector<int>> pacificAtlantic(vector<vector<int>>& heights) {
        int m = static_cast<int>(heights.size());
        int n = static_cast<int>(heights[0].size());

        vector<vector<bool>> pacific(m, vector<bool>(n, false));
        vector<vector<bool>> atlantic(m, vector<bool>(n, false));

        queue<pair<int, int>> pacQ;
        queue<pair<int, int>> atlQ;

        for (int c = 0; c < n; ++c) {
            pacific[0][c] = true;
            pacQ.push({0, c});

            atlantic[m - 1][c] = true;
            atlQ.push({m - 1, c});
        }

        for (int r = 0; r < m; ++r) {
            pacific[r][0] = true;
            pacQ.push({r, 0});

            atlantic[r][n - 1] = true;
            atlQ.push({r, n - 1});
        }

        bfsOcean(heights, pacQ, pacific);
        bfsOcean(heights, atlQ, atlantic);

        vector<vector<int>> result;
        for (int r = 0; r < m; ++r) {
            for (int c = 0; c < n; ++c) {
                if (pacific[r][c] && atlantic[r][c]) {
                    result.push_back({r, c});
                }
            }
        }

        return result;
    }
};
```

### Approach 2: DFS From Both Oceans
```cpp
#include <vector>
using namespace std;

class SolutionDFS {
public:
    int dr[4] = {-1, 1, 0, 0};
    int dc[4] = {0, 0, -1, 1};

    void dfsOcean(int r, int c, const vector<vector<int>>& heights,
                  vector<vector<bool>>& reachable) {
        int m = static_cast<int>(heights.size());
        int n = static_cast<int>(heights[0].size());
        reachable[r][c] = true;

        for (int d = 0; d < 4; ++d) {
            int nr = r + dr[d];
            int nc = c + dc[d];
            if (nr >= 0 && nr < m && nc >= 0 && nc < n &&
                !reachable[nr][nc] && heights[nr][nc] >= heights[r][c]) {
                dfsOcean(nr, nc, heights, reachable);
            }
        }
    }

    vector<vector<int>> pacificAtlantic(vector<vector<int>>& heights) {
        int m = static_cast<int>(heights.size());
        int n = static_cast<int>(heights[0].size());

        vector<vector<bool>> pacific(m, vector<bool>(n, false));
        vector<vector<bool>> atlantic(m, vector<bool>(n, false));

        for (int c = 0; c < n; ++c) {
            dfsOcean(0, c, heights, pacific);
            dfsOcean(m - 1, c, heights, atlantic);
        }
        for (int r = 0; r < m; ++r) {
            dfsOcean(r, 0, heights, pacific);
            dfsOcean(r, n - 1, heights, atlantic);
        }

        vector<vector<int>> result;
        for (int r = 0; r < m; ++r) {
            for (int c = 0; c < n; ++c) {
                if (pacific[r][c] && atlantic[r][c]) {
                    result.push_back({r, c});
                }
            }
        }
        return result;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **Reversing the inequality (`heights[nr][nc] >= heights[r][c]`):** Forward water flow goes from higher/equal to lower/equal (`curr -> next` when `heights[curr] >= heights[next]`). Walking *backward* from the ocean to `(nr, nc)` is valid when water from `(nr, nc)` can flow into `(r, c)`, which means `heights[nr][nc] >= heights[r][c]`.
* **Two separate reachability grids (`pacific` and `atlantic`):** Keeps the two ocean searches independent so we can take their set intersection at the end.

---

## 6. Key Intuition & Complexity

### Key Intuition
* Instead of checking every cell's downward paths to two oceans, treat the ocean borders as **multi-source origins** and traverse to **higher-or-equal** neighboring cells (`>=`) to find every cell that can drain into each ocean.

### Complexity Analysis
* **Time Complexity:** $O(M \cdot N)$ — each ocean BFS/DFS visits each of the $MN$ cells at most once.
* **Space Complexity:** $O(M \cdot N)$ — two boolean grids plus the BFS queue / recursion stack.

---

## 7. Common Mistakes to Avoid
* **Using `>` instead of `>=`:** Flat terrain (`heights[nr][nc] == heights[r][c]`) allows water to flow in both directions.
* **Using `<=` instead of `>=` during reverse traversal:** Reverses the height condition in the wrong direction.

---

## 8. Follow-Up Questions
1. **Can we combine `pacific` and `atlantic` into a single `visited[m][n]` bitmask (`1` = Pacific, `2` = Atlantic, `3` = both)?** Yes—push Pacific sources with bit `1` and Atlantic sources with bit `2`, propagating bits via `nextMask |= currMask` when `heights[nr][nc] >= heights[r][c]`.
