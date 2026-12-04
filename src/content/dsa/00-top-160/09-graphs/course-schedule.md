---
title: Course Schedule
order: 94
subsection: "Graphs"
difficulty: Medium
leetcode: https://leetcode.com/problems/course-schedule/
tags: [dsa, cpp, faang-160, graphs, topological-sort, bfs, dfs]
---

# LeetCode 207 — Course Schedule

**LeetCode:** [Course Schedule](https://leetcode.com/problems/course-schedule/)

## Problem

There are a total of `numCourses` courses you have to take, labeled from `0` to `numCourses - 1`. You are given an array `prerequisites` where `prerequisites[i] = [a_i, b_i]` indicates that you **must take course `b_i` first** if you want to take course `a_i`. Return `true` if you can finish all courses, or `false` otherwise.

**Example:**
```text
Input:  numCourses = 2, prerequisites = {{1, 0}}
Output: true
Explanation: Directed edge 0 -> 1 is acyclic (DAG), so all 2 courses can be completed.
```

---

## Optimal Approach: Kahn's Algorithm (In-Degree BFS Cycle Detection)

### 1. Core Intuition

A directed prerequisite graph can be completed if and only if it is a **Directed Acyclic Graph (DAG)** (contains no directed cycles):
1. Build directed adjacency lists `adj[prereq].push_back(course)` and compute `indegree[course]` for every node `0 .. numCourses - 1`.
2. Push all courses with `indegree[c] == 0` (no remaining prerequisites) into a FIFO `queue<int> q`.
3. While `!q.empty()`:
   - Pop `u`, increment `++completed`, and decrement `--indegree[v]` for each dependent course `v` in `adj[u]`.
   - Whenever `indegree[v] == 0`, push `v` into `q`.
4. Return `completed == numCourses` (any cycle traps its members with `indegree >= 1` so `completed < numCourses`).

### 2. Optimal C++ Solution

```cpp
#include <queue>
#include <vector>
using namespace std;

class Solution {
public:
    bool canFinish(int numCourses, vector<vector<int>>& prerequisites) {
        vector<vector<int>> adj(numCourses);
        vector<int> indegree(numCourses, 0);

        for (const auto& edge : prerequisites) {
            int course = edge[0];
            int prereq = edge[1];
            adj[prereq].push_back(course);
            ++indegree[course];
        }

        queue<int> q;
        for (int c = 0; c < numCourses; ++c) {
            if (indegree[c] == 0) {
                q.push(c);
            }
        }

        int completed = 0;
        while (!q.empty()) {
            int u = q.front();
            q.pop();
            ++completed;

            for (int v : adj[u]) {
                if (--indegree[v] == 0) {
                    q.push(v);
                }
            }
        }

        return completed == numCourses;
    }
};
```

### 3. Detailed Dry Run

**Input:** `numCourses = 2`, `prerequisites = {{1, 0}, {0, 1}}`

- `adj[0] = {1}, adj[1] = {0}`, `indegree = {1, 1}`.
- No node has `indegree == 0` $\rightarrow$ `q` is empty, `completed = 0`.
- `0 == 2` is `false` $\rightarrow$ returns `false`.

**Final Output:** `false`

### 4. Why This Works

Every vertex in a directed cycle always has at least one incoming edge from another vertex in that cycle, so its in-degree can never drop to `0`—making `completed == numCourses` both necessary and sufficient for cycle freedom.

### 5. Important Edge Cases & Follow-Ups

- **Empty `prerequisites` (`{}`):** Every course starts with `indegree == 0`, `completed == numCourses`, returning `true`.
- **Self-loop (`{{0, 0}}`):** `indegree[0] == 1` never reaches `0`, returning `false`.
- **Follow-up — 3-Color DFS Cycle Detection:** Maintain `state[u] in {0=unvisited, 1=visiting, 2=visited}`; hitting a node with `state[v] == 1` detects a back-edge cycle in $O(V + E)$ time.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(V + E)$ | Processes each of the $V$ courses and $E$ prerequisite edges once. |
| **Space** | $O(V + E)$ | Adjacency list stores $E$ edges; `indegree` and `queue` store up to $V$ nodes. |

> **Interview Pattern:** Kahn's In-Degree Topological BFS (`completed == V` $\iff$ DAG). Preferred in interviews because it avoids recursion stack limits and directly extends to Course Schedule II (LC 210).
