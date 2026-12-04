---
title: Number of Connected Components in an Undirected Graph
order: 97
subsection: "Graphs"
difficulty: Medium
leetcode: https://leetcode.com/problems/number-of-connected-components-in-an-undirected-graph/
tags: [dsa, cpp, faang-160, graphs, union-find, dfs, bfs]
---

# LeetCode 323 — Number of Connected Components in an Undirected Graph

**LeetCode:** [Number of Connected Components in an Undirected Graph](https://leetcode.com/problems/number-of-connected-components-in-an-undirected-graph/)

## Problem

You have a graph of `n` nodes labeled from `0` to `n - 1` and an array of undirected `edges`. Return the **number of connected components** in the graph.

**Example:**
```text
Input:  n = 5, edges = {{0, 1}, {1, 2}, {3, 4}}
Output: 2
Explanation: Starting with n = 5 isolated components, each edge connecting two distinct components decrements the count by 1.
```

---

## Optimal Approach: Disjoint Set Union Component Counter

### 1. Core Intuition

Start with `int components = n` (each vertex in its own singleton set) and process edges one by one using **Disjoint Set Union (DSU)**:
- Whenever `unite(u, v)` merges two previously separate roots (`find(u) != find(v)`), two components coalesce into one, so decrement `--components`.
- Whenever `find(u) == find(v)`, `u` and `v` are already connected, leaving `components` unchanged.

### 2. Optimal C++ Solution

```cpp
#include <numeric>
#include <utility>
#include <vector>
using namespace std;

class Solution {
    struct DSU {
        vector<int> parent;
        vector<int> sz;
        int components;

        explicit DSU(int n) : parent(n), sz(n, 1), components(n) {
            iota(parent.begin(), parent.end(), 0);
        }

        int find(int x) {
            if (parent[x] != x) {
                parent[x] = find(parent[x]);
            }
            return parent[x];
        }

        void unite(int a, int b) {
            int ra = find(a);
            int rb = find(b);
            if (ra == rb) return;
            if (sz[ra] < sz[rb]) swap(ra, rb);
            parent[rb] = ra;
            sz[ra] += sz[rb];
            --components;
        }
    };

public:
    int countComponents(int n, vector<vector<int>>& edges) {
        DSU dsu(n);
        for (const auto& e : edges) {
            dsu.unite(e[0], e[1]);
        }
        return dsu.components;
    }
};
```

### 3. Detailed Dry Run

**Input:** `n = 5`, `edges = {{0, 1}, {1, 2}, {2, 0}, {3, 4}}`

- Init: `components = 5`.
- `unite(0, 1)` $\rightarrow$ merges `{0}` and `{1}`, `components = 4`.
- `unite(1, 2)` $\rightarrow$ merges `{0, 1}` and `{2}`, `components = 3`.
- `unite(2, 0)` $\rightarrow$ `find(2) == find(0)`, no-op, `components = 3`.
- `unite(3, 4)` $\rightarrow$ merges `{3}` and `{4}`, `components = 2`.

**Final Output:** `2`

### 4. Why This Works

DSU maintains the exact partition of vertices into equivalence classes under reachability without allocating $O(V + E)$ adjacency list vectors.

### 5. Important Edge Cases & Follow-Ups

- **Zero edges (`edges = {}`):** Returns `n`.
- **Follow-up — Number of Provinces (LC 547):** Identical DSU component counting over an $N \times N$ adjacency matrix (`isConnected[i][j] == 1`).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(V + E \cdot \alpha(V))$ | $O(V)$ DSU initialization plus $E$ inverse-Ackermann union operations. |
| **Space** | $O(V)$ | Stores only `parent` and `sz` arrays of size $V$. |

> **Interview Pattern:** Incremental DSU Component Tracking (`--components` on every distinct-root merge). Ideal for streaming edge queries.
