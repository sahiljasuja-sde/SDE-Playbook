---
title: "Path With Minimum Effort – LeetCode 1631 (Medium)"
order: 2546
difficulty: Medium
subsection: "Shortest Path Algorithms"
tags: [dsa, cpp, graphs, graph-roadmap, shortest-path]
companies: [Google, Amazon, Microsoft]
---

# Path With Minimum Effort – LeetCode 1631 (Medium)

* **LeetCode Link:** [LeetCode 1631 – Path With Minimum Effort](https://leetcode.com/problems/path-with-minimum-effort/)
* **Priority:** **P2 – Important** *(Shortest path with a minimax cost)*
* **Topic & Difficulty:** Dijkstra's Algorithm on a Grid — **Medium**
* **Companies:** Google, Amazon, Microsoft

---

## 1. Topic Explanation: Minimax Path Cost

The effort of a path is the **maximum** absolute height difference across any adjacent step on that path. The objective is to minimize this maximum, so a route's cost is combined with an edge using `max`, not addition.

## 2. Problem Explanation

Given a `rows × columns` height grid, move between four-directionally adjacent cells. Return the smallest possible effort from the top-left to the bottom-right cell.

## 3. Example & Walkthrough

```text
heights = [[1,2,2], [3,8,2], [5,3,5]]
```

One route goes right, right, down, down. Its step differences are `1, 0, 0, 3`, so its effort is `3`. No route can achieve a smaller maximum difference; return `3`.

## 4. C++ Code Solution

```cpp
#include <algorithm>
#include <cstdlib>
#include <functional>
#include <limits>
#include <queue>
#include <tuple>
#include <vector>
using namespace std;

class Solution {
public:
    int minimumEffortPath(vector<vector<int>>& heights) {
        int rows = static_cast<int>(heights.size());
        int columns = static_cast<int>(heights[0].size());
        const int infinity = numeric_limits<int>::max();
        vector<vector<int>> effort(rows, vector<int>(columns, infinity));
        using State = tuple<int, int, int>;
        priority_queue<State, vector<State>, greater<State>> pending;

        effort[0][0] = 0;
        pending.push({0, 0, 0});
        const int dr[] = {1, -1, 0, 0};
        const int dc[] = {0, 0, 1, -1};

        while (!pending.empty()) {
            auto [currentEffort, row, column] = pending.top();
            pending.pop();
            if (currentEffort != effort[row][column]) continue;
            if (row == rows - 1 && column == columns - 1) return currentEffort;

            for (int direction = 0; direction < 4; ++direction) {
                int nextRow = row + dr[direction];
                int nextColumn = column + dc[direction];
                if (nextRow < 0 || nextRow >= rows || nextColumn < 0 || nextColumn >= columns) continue;

                int stepEffort = abs(heights[row][column] - heights[nextRow][nextColumn]);
                int candidate = max(currentEffort, stepEffort);
                if (candidate < effort[nextRow][nextColumn]) {
                    effort[nextRow][nextColumn] = candidate;
                    pending.push({candidate, nextRow, nextColumn});
                }
            }
        }
        return 0;
    }
};
```

## 5. Code Explanation

`effort[r][c]` stores the smallest known possible maximum step difference from the start to cell `(r,c)`. A transition takes the maximum of the path effort so far and the next step's height difference. The min-heap ensures the destination is finalized at its minimum effort.

## 6. Key Intuition & Complexity

This is Dijkstra's algorithm over a grid with a minimax path-combination rule.

* **Time:** `O(RC log(RC))`.
* **Space:** `O(RC)`.

## 7. Common Mistakes to Avoid

* Summing height differences; the path cost is their maximum.
* Using a FIFO queue as if all transitions had equal cost.
* Returning when the destination is first discovered rather than when its best state is removed from the min-heap.

## 8. Follow-Up Questions

1. How could binary search on the allowed effort be combined with BFS?
2. How could DSU be used while processing grid edges in increasing order of difference?
