---
title: Redundant Connection
order: 98
subsection: "Graphs"
difficulty: Medium
leetcode: https://leetcode.com/problems/redundant-connection/
tags: [dsa, cpp, faang-160, graphs, union-find]
---

# LeetCode 684 — Redundant Connection

**LeetCode:** [Redundant Connection](https://leetcode.com/problems/redundant-connection/)

## Problem

In this problem, a tree is an undirected graph that is connected and has no cycles. You are given a graph that started as a tree with `n` nodes labeled from `1` to `n`, with **one additional edge added**. Return an edge that can be removed so that the resulting graph is a tree of `n` nodes. If there are multiple answers, return the answer that occurs **last** in the input.

**Example:**
```text
Input:  edges = {{1, 2}, {1, 3}, {2, 3}}
Output: {2, 3}
Explanation: {2, 3} is the unique edge whose endpoints are already connected when scanning edges left-to-right.
```

---

## Optimal Approach: Online Disjoint Set Union First-Cycle Edge Detection

### 1. Core Intuition

Adding 1 extra edge to an $n$-node tree produces a graph with $n$ edges containing **exactly one cycle**, and removing *any* edge on that cycle restores a valid spanning tree:
1. Scan `edges` in order from index `0` to `n - 1` using a 1-indexed DSU (`parent` of size `n + 1`).
2. For each edge `[u, v]`:
   - If `dsu.unite(u, v)` returns `false` (`find(u) == find(v)`), `u` and `v` are already connected via an earlier path, so `[u, v]` closes the unique cycle—and because all other cycle edges appeared *earlier* in `edges`, `[u, v]` is automatically the **last** cycle edge in the input! Return `[u, v]` immediately.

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

        explicit DSU(int n) : parent(n + 1), sz(n + 1, 1) {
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
    vector<int> findRedundantConnection(vector<vector<int>>& edges) {
        int n = static_cast<int>(edges.size());
        DSU dsu(n);

        for (const auto& edge : edges) {
            if (!dsu.unite(edge[0], edge[1])) {
                return edge;
            }
        }

        return {};
    }
};
```

### 3. Detailed Dry Run

**Input:** `edges = {{1, 2}, {2, 3}, {3, 4}, {1, 4}, {1, 5}}` (`n = 5`)

- `unite(1, 2)` $\rightarrow$ `true` (`{1, 2}`).
- `unite(2, 3)` $\rightarrow$ `true` (`{1, 2, 3}`).
- `unite(3, 4)` $\rightarrow$ `true` (`{1, 2, 3, 4}`).
- `unite(1, 4)` $\rightarrow$ `find(1) == find(4)` $\rightarrow$ returns `{1, 4}` immediately!

**Final Output:** `{1, 4}`

### 4. Why This Works

Because the graph has only one simple cycle of $k$ edges, the first $k - 1$ cycle edges encountered merge its vertices into one component, and the $k$-th (final) cycle edge in `edges` is guaranteed to be the first edge whose endpoints already share a root.

### 5. Important Edge Cases & Follow-Ups

- **1-indexed node labels (`1 .. n`):** Sizing `parent` and `sz` to `n + 1` avoids off-by-one out-of-bounds access.
- **Follow-up — Directed graph version (Redundant Connection II, LC 685):** Handle two distinct failure cases: a node with `indegree == 2` (two candidate parent edges) vs. a pure directed cycle where all nodes have `indegree == 1`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \cdot \alpha(n))$ | Scans at most $n$ edges with near-$O(1)$ amortized DSU operations. |
| **Space** | $O(n)$ | Stores `parent` and `sz` vectors of size `n + 1`. |

> **Interview Pattern:** Online DSU Cycle-Closing Edge (`if (!dsu.unite(u, v)) return edge;`). Solves undirected redundant edge identification in a single pass.
