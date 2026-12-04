---
title: Shortest Path Visiting All Nodes
order: 1099
difficulty: Hard
leetcode: https://leetcode.com/problems/shortest-path-visiting-all-nodes/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, bitmask, bfs, graph]
subsection: "Dynamic Programming - Bitmask, Digit, and Advanced DP"
---

# LeetCode 847 — Shortest Path Visiting All Nodes

**LeetCode:** [Shortest Path Visiting All Nodes](https://leetcode.com/problems/shortest-path-visiting-all-nodes/)

## Problem

You have an undirected, connected graph of `n` nodes labeled from `0` to `n - 1`. You are given an array `graph` where `graph[i]` is a list of all the nodes connected with node `i` by an edge. Return *the length of the shortest path that visits every node*. You may start and stop at any node, you may revisit nodes multiple times, and you may reuse edges.

**Example:**
```text
Input:  graph = {{1, 2, 3}, {0}, {0}, {0}}
Output: 4
Explanation: One shortest path visiting all 4 nodes is 1 -> 0 -> 2 -> 0 -> 3 (length 4).
```

---

## Optimal Approach: Multi-Source Bitmask State-Space BFS ($O(n^2 \cdot 2^n)$)

### 1. Core Intuition

Because `n <= 12`, represent the subset of visited vertices as an `n`-bit integer `mask` (`0 <= mask < (1 << n)`). A search state is uniquely defined by the pair **`(mask, u)`**—the set of nodes visited so far together with the current vertex `u`:
- Because every edge traversal has unit weight `1`, a **level-by-level multi-source BFS** seeded with `(1 << u, u)` for all `u in [0, n - 1]` is guaranteed to reach `mask == (1 << n) - 1` in the **minimum possible number of steps**.
- Track `visited[mask][u]` so each `(mask, u)` state is enqueued at most once.

### 2. Optimal C++ Solution

```cpp
#include <queue>
#include <utility>
#include <vector>
using namespace std;

class Solution {
public:
    int shortestPathLength(vector<vector<int>>& graph) {
        int n = static_cast<int>(graph.size());
        if (n <= 1) {
            return 0;
        }

        int fullMask = (1 << n) - 1;
        vector<vector<bool>> visited(1 << n, vector<bool>(n, false));
        queue<pair<int, int>> q; // {visitedMask, currentNode}

        for (int u = 0; u < n; ++u) {
            int initMask = 1 << u;
            visited[initMask][u] = true;
            q.emplace(initMask, u);
        }

        int steps = 0;
        while (!q.empty()) {
            int levelSize = static_cast<int>(q.size());
            while (levelSize-- > 0) {
                auto [mask, u] = q.front();
                q.pop();

                for (int v : graph[u]) {
                    int nextMask = mask | (1 << v);
                    if (nextMask == fullMask) {
                        return steps + 1;
                    }
                    if (!visited[nextMask][v]) {
                        visited[nextMask][v] = true;
                        q.emplace(nextMask, v);
                    }
                }
            }
            ++steps;
        }

        return 0;
    }
};
```

### 3. Detailed Dry Run

**Input:** `graph = {{1, 2, 3}, {0}, {0}, {0}}` (`n = 4`, `fullMask = 1111_2 = 15`)

- `steps = 0`: queue initialized with `(0001, 0), (0010, 1), (0100, 2), (1000, 3)`.
- `steps = 1`: `(0010, 1)` visits `0` $\rightarrow$ enqueues `(0011, 0)`.
- `steps = 2`: `(0011, 0)` visits `2` $\rightarrow$ enqueues `(0111, 2)`.
- `steps = 3`: `(0111, 2)` visits `0` $\rightarrow$ enqueues `(0111, 0)`.
- `steps = 4`: `(0111, 0)` visits `3` $\rightarrow$ `nextMask = 1111_2 == fullMask` $\rightarrow$ immediately returns `3 + 1 = 4`.

**Final Output:** `4`

### 4. Why This Works

Augmenting each vertex `u` with its visited-history bitmask `mask` turns a cyclic graph walk (where vertices may be revisited) into a shortest-path search over a finite state graph of size $n \cdot 2^n$.

### 5. Important Edge Cases & Follow-Ups

- **Single node (`graph = {{}}`):** `n <= 1` returns `0` immediately without entering the BFS loop.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n^2 \cdot 2^n)$ | At most $n \cdot 2^n$ `(mask, u)` states, each scanning up to $n - 1$ incident edges. |
| **Space** | $O(n \cdot 2^n)$ | Stores the `2^n x n` boolean `visited` table and BFS queue. |

> **Interview Pattern:** Augmented State-Space Bitmask BFS (`(visitedMask, currentNode)` for shortest Hamiltonian walk with revisits allowed).
