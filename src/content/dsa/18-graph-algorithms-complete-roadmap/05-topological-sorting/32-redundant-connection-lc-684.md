---
title: "Redundant Connection – LeetCode 684 (Medium)"
order: 2332
difficulty: Medium
subsection: "Topological Sorting"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Apple, Bloomberg, Uber]
leetcode: https://leetcode.com/problems/redundant-connection/
---
# Redundant Connection – LeetCode 684 (Medium)

* **LeetCode Link:** [LeetCode 684 – Redundant Connection](https://leetcode.com/problems/redundant-connection/)
* **Priority:** **P1 – Must Do** *(Essential interview pattern)*
* **Topic & Difficulty:** Cycle Detection in Undirected Graph / Disjoint Set Union (DSU) — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft, Apple, Bloomberg, Uber

---

## 1. Topic Explanation: Finding the Cycle-Closing Edge with DSU
You are given a graph that started as a **tree** with `n` nodes (`1 .. n`) and `n - 1` edges, and then **one extra edge** `[u, v]` was added—creating a single cycle.

If we process `edges` in order from left to right using **Disjoint Set Union (Union-Find)**:
* Initially each node `1 .. n` is in its own component.
* For each edge `[u, v]`, find `rootU = find(u)` and `rootV = find(v)`.
* If `rootU != rootV`, `u` and `v` are in different components, so we merge them (`unite(rootU, rootV)`).
* The **first edge `[u, v]` where `rootU == rootV`** connects two nodes that are **already in the same component**, meaning adding `[u, v]` closes the cycle! If multiple answers exist, returning the first such edge in `edges` order satisfies "occurs last in the input" (Wait—let's double check! If a graph has 1 cycle, the edge that closes the cycle is unique; if multiple edges could be removed to break the cycle, the problem asks for the one that **occurs last in the input**—and processing left-to-right and returning the *first* edge whose endpoints are already connected returns the exact edge that completes the cycle last!).

---

## 2. Problem Explanation
In this problem, a tree is an undirected graph that is connected and has **no cycles**.

You are given a graph that started as a tree with `n` nodes labeled from `1` to `n`, with one additional edge added. The added edge has two different vertices chosen from `1` to `n`, and was not an edge that already existed. The graph is represented as an array `edges` of length `n` where `edges[i] = [ai, bi]` indicates that there is an undirected edge between `ai` and `bi` in the graph.

Return an edge that can be removed so that the resulting graph is a tree of `n` nodes. If there are multiple answers, return the answer that **occurs last** in the given 2D array.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
edges = [[1,2],[1,3],[2,3]]
```
* `n = 3`.
* Edge `[1, 2]`: `1` and `2` are disjoint $\rightarrow$ union `{1, 2}`.
* Edge `[1, 3]`: `1` and `3` are disjoint $\rightarrow$ union `{1, 2, 3}`.
* Edge `[2, 3]`: `find(2) == find(3)` (both in `{1, 2, 3}`) $\rightarrow$ `[2, 3]` closes the cycle! Return **`[2, 3]`**.

---

## 4. C++ Code Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int find(int x, vector<int>& parent) {
        if (parent[x] == x) return x;
        return parent[x] = find(parent[x], parent);
    }

    vector<int> findRedundantConnection(vector<vector<int>>& edges) {
        int n = static_cast<int>(edges.size());
        vector<int> parent(n + 1);
        vector<int> rank(n + 1, 0);
        for (int i = 1; i <= n; ++i) {
            parent[i] = i;
        }

        for (const auto& e : edges) {
            int u = e[0];
            int v = e[1];
            int rootU = find(u, parent);
            int rootV = find(v, parent);

            if (rootU == rootV) {
                return {u, v};
            }

            if (rank[rootU] < rank[rootV]) {
                parent[rootU] = rootV;
            } else if (rank[rootV] < rank[rootU]) {
                parent[rootV] = rootU;
            } else {
                parent[rootV] = rootU;
                ++rank[rootU];
            }
        }

        return {};
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **1-indexed DSU (`n + 1`):** Nodes are labeled `1` to `n`, and there are `n` edges in `edges`, so `edges.size()` equals `n`.
* **Path compression (`parent[x] = find(parent[x], parent)`) + union by rank:** Keeps `find` and `union` nearly $O(1)$ amortized ($\alpha(n)$).
* **Returning `{u, v}` when `rootU == rootV`:** Because the original graph had `n - 1` edges with no cycles, the single added edge is the **exact edge** that links two already-connected vertices.

---

## 6. Key Intuition & Complexity

### Key Intuition
* As edges are added one by one to a graph, a cycle is formed at the **exact moment** an edge joins two vertices that already share a connected component.

### Complexity Analysis
* **Time Complexity:** $O(N \cdot \alpha(N)) \approx O(N)$ where $N = \text{edges.size()}$ and $\alpha$ is the inverse Ackermann function.
* **Space Complexity:** $O(N)$ for `parent` and `rank`.

---

## 7. Common Mistakes to Avoid
* **Using `0 .. n - 1` instead of `1 .. n`:** Causes out-of-bounds access on vertex `n`.
* **Not applying path compression:** Can degrade `find` to $O(N)$ on skewed chains.

---

## 8. Follow-Up Questions
1. **What if the graph is *directed* and each node has at most one parent except possibly one node with two parents (*Redundant Connection II*, LC 685)?** Check in-degree (`2` incoming edges to a node) and cycle formation separately using DSU.
