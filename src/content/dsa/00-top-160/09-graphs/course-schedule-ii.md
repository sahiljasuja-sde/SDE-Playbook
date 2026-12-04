---
title: Course Schedule II
order: 95
subsection: "Graphs"
difficulty: Medium
leetcode: https://leetcode.com/problems/course-schedule-ii/
tags: [dsa, cpp, faang-160, graphs, topological-sort, bfs]
---

# LeetCode 210 — Course Schedule II

**LeetCode:** [Course Schedule II](https://leetcode.com/problems/course-schedule-ii/)

## Problem

There are a total of `numCourses` courses labeled from `0` to `numCourses - 1`. Given `prerequisites` where `prerequisites[i] = [a_i, b_i]` means you must take `b_i` before `a_i`, return the **ordering of courses** you should take to finish all courses. If there are multiple valid answers, return any of them; if it is impossible to finish all courses, return an **empty array**.

**Example:**
```text
Input:  numCourses = 4, prerequisites = {{1, 0}, {2, 0}, {3, 1}, {3, 2}}
Output: {0, 1, 2, 3}
Explanation: Recording nodes as Kahn's BFS pops them emits a valid topological ordering directly.
```

---

## Optimal Approach: Kahn's Topological Sort Ordering

### 1. Core Intuition

Extend Course Schedule (LC 207) by appending each dequeued node `u` directly into `vector<int> order`:
1. Build `adj[prereq].push_back(course)` and `indegree[course]`.
2. Enqueue all vertices with `indegree[c] == 0`.
3. As each vertex `u` is popped from `q`, push `order.push_back(u)` and decrement `--indegree[v]` for all outgoing neighbors `v`, enqueuing `v` when `indegree[v] == 0`.
4. If `static_cast<int>(order.size()) == numCourses`, return `order`; otherwise a cycle prevented completing all courses, so return `{}`.

### 2. Optimal C++ Solution

```cpp
#include <queue>
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> findOrder(int numCourses, vector<vector<int>>& prerequisites) {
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

        vector<int> order;
        order.reserve(numCourses);

        while (!q.empty()) {
            int u = q.front();
            q.pop();
            order.push_back(u);

            for (int v : adj[u]) {
                if (--indegree[v] == 0) {
                    q.push(v);
                }
            }
        }

        if (static_cast<int>(order.size()) != numCourses) {
            return {};
        }
        return order;
    }
};
```

### 3. Detailed Dry Run

**Input:** `numCourses = 4`, `prerequisites = {{1, 0}, {2, 0}, {3, 1}, {3, 2}}`

- `indegree = {0, 1, 1, 2}`, `q = {0}`.
- Pop `0`: `order = {0}`, decrements `1` and `2` to `0` $\rightarrow$ `q = {1, 2}`.
- Pop `1`: `order = {0, 1}`, decrements `3` to `1`.
- Pop `2`: `order = {0, 1, 2}`, decrements `3` to `0` $\rightarrow$ `q = {3}`.
- Pop `3`: `order = {0, 1, 2, 3}`.
- `order.size() == 4 == numCourses` $\rightarrow$ returns `{0, 1, 2, 3}`.

**Final Output:** `{0, 1, 2, 3}`

### 4. Why This Works

A vertex `v` enters `q` only after *every* incoming prerequisite edge `(u, v)` has been processed and `u` has already been placed into `order`, guaranteeing all prerequisites precede `v`.

### 5. Important Edge Cases & Follow-Ups

- **Cycle present (`numCourses = 2, prerequisites = {{1, 0}, {0, 1}}`):** `order.size() == 0 != 2` returns `{}`.
- **Follow-up — Lexicographically smallest valid course order:** Replace `queue<int>` with a Min-Heap `priority_queue<int, vector<int>, greater<int>>` in $O((V + E) \log V)$ time.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(V + E)$ | Visits every vertex and directed edge once. |
| **Space** | $O(V + E)$ | Adjacency list, in-degree array, queue, and output order vector. |

> **Interview Pattern:** Kahn's Topological Ordering (`order.push_back(u)` on pop; `order.size() == V ? order : {}`). Standard dependency-resolution algorithm for build systems and task pipelines.
