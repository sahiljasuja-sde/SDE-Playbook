---
title: Graph Valid Tree
order: 96
subsection: "Graphs"
difficulty: Medium
leetcode: https://leetcode.com/problems/graph-valid-tree/
tags: [dsa, cpp, faang-160, graphs, union-find, dfs, bfs]
---

# LeetCode 261 — Graph Valid Tree

**LeetCode:** [Graph Valid Tree](https://leetcode.com/problems/graph-valid-tree/)

## Problem

You have a graph of `n` nodes labeled from `0` to `n - 1`, and an array of undirected `edges`. Write a function to check whether these edges make up a **valid tree**.

**Example:**
```text
Input:  n = 5, edges = {{0, 1}, {0, 2}, {0, 3}, {1, 4}}
Output: true
Explanation: A graph on n vertices is a tree iff it has exactly n - 1 edges and zero cycles.
```

---

## Optimal Approach: Edge-Count Precheck + Disjoint Set Union (Union-Find)

### 1. Core Intuition

By graph theory, any two of the following three properties imply the third for an undirected graph on $n$ vertices:
1. It has **exactly $n - 1$ edges**.
2. It is **acyclic** (no cycles).
3. It is **connected** (1 connected component).

Checking `edges.size() == n - 1` upfront in $O(1)$ guarantees that if we find **zero cycles** while uniting all $n - 1$ edges via **Disjoint Set Union (DSU)**, the graph is automatically a single connected tree:
- If `static_cast<int>(edges.size()) != n - 1`, return `false` immediately.
- Initialize DSU with path compression and union by rank/size; for each `[u, v]` in `edges`, if `!dsu.unite(u, v)` (`find(u) == find(v)`), an edge connects two nodes already in the same component—forming a cycle $\rightarrow$ return `false`.
- Return `true`.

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

        explicit DSU(int n) : parent(n), sz(n, 1) {
            iota(parent.begin(), parent.end(), 0);
        }

        int find(int x) {
            if (parent[x] != x) {
                parent[x] = find(parent[x]);
            }
            return parent[x];
        }

        bool unite(int a, int b) {
            int ra = find(a);
            int rb = find(b);
            if (ra == rb) return false;
            if (sz[ra] < sz[rb]) swap(ra, rb);
            parent[rb] = ra;
            sz[ra] += sz[rb];
            return true;
        }
    };

public:
    bool validTree(int n, vector<vector<int>>& edges) {
        if (static_cast<int>(edges.size()) != n - 1) {
            return false;
        }

        DSU dsu(n);
        for (const auto& e : edges) {
            if (!dsu.unite(e[0], e[1])) {
                return false;
            }
        }

        return true;
    }
};
```

### 3. Detailed Dry Run

**Input:** `n = 5`, `edges = {{0, 1}, {1, 2}, {2, 3}, {1, 3}, {1, 4}}`

- `edges.size() == 5 != 4` $\rightarrow$ returns `false` immediately in $O(1)$ time!

**Input 2:** `n = 4`, `edges = {{0, 1}, {1, 2}, {2, 0}}`

- `edges.size() == 3 == 4 - 1`.
- `unite(0, 1)` $\rightarrow$ `true`; `unite(1, 2)` $\rightarrow$ `true`; `unite(2, 0)` $\rightarrow$ `find(2) == find(0)` $\rightarrow$ returns `false`!

**Final Output:** `false`

### 4. Why This Works

Every successful `unite` reduces the number of connected components by `1`. Starting from $n$ isolated vertices, $n - 1$ cycle-free merges reduce the component count to $n - (n - 1) = 1$, proving full connectivity without needing a separate graph traversal.

### 5. Important Edge Cases & Follow-Ups

- **Single node with zero edges (`n = 1, edges = {}`):** `0 == 1 - 1`, loop runs 0 times, returns `true`.
- **Disconnected graph with $n - 1$ edges (`n = 4, edges = {{0, 1}, {1, 2}, {2, 0}}`):** Caught by cycle detection on `{2, 0}`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \cdot \alpha(n))$ | Performs $n - 1$ near-constant amortized DSU operations (after $O(1)$ edge count check). |
| **Space** | $O(n)$ | Stores `parent` and `sz` vectors of length $n$ without building adjacency lists. |

> **Interview Pattern:** Tree Theorem (`E == V - 1` + Acyclic $\iff$ Connected Tree) + Disjoint Set Union. Cleaner and faster than building adjacency lists for undirected cycle/connectivity verification.
