---
title: "Graph Valid Tree – LeetCode 261 (Medium)"
order: 2231
difficulty: Medium
subsection: "Cycle Detection and Bipartite Graphs"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, LinkedIn, Goldman Sachs]
leetcode: https://leetcode.com/problems/graph-valid-tree/
---
# Graph Valid Tree – LeetCode 261 (Medium)

* **LeetCode Link:** [LeetCode 261 – Graph Valid Tree](https://leetcode.com/problems/graph-valid-tree/) *(also LintCode 178)*
* **Priority:** **P1 – Must Do** *(Essential interview pattern)*
* **Topic & Difficulty:** Cycle Detection in Undirected Graphs / Tree Properties (DFS / BFS / DSU) — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft, LinkedIn, Goldman Sachs

---

## 1. Topic Explanation: Necessary and Sufficient Conditions for a Tree
An undirected graph with `n` vertices (`0 .. n - 1`) and `E = edges.size()` edges is a **valid tree** **if and only if**:
1. **`edges.size() == n - 1`**, **AND**
2. **The graph has no cycles** (equivalently, **the graph is connected**—any two of the three properties *connected*, *acyclic*, and *`E == n - 1`* imply the third!).

Because `edges.size() == n - 1` is a quick constant-time check upfront:
* If `edges.size() != n - 1`, it **cannot** be a tree (`return false` immediately).
* Once `edges.size() == n - 1` holds, the graph is a tree **if and only if** it is **connected** (a single DFS/BFS from node `0` visits all `n` nodes, or DSU merges all `n` nodes into 1 component).

---

## 2. Problem Explanation
You have a graph of `n` nodes labeled from `0` to `n - 1` and a list of `edges` (each `edges[i] = [ai, bi]` indicating an undirected edge between `ai` and `bi`).

Return `true` if the edges of the given graph make up a **valid tree**, and `false` otherwise.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1 (Valid Tree)
```text
n = 5, edges = [[0,1],[0,2],[0,3],[1,4]]
```
* `edges.size() == 4 == n - 1`.
* Starting at `0`, BFS/DFS visits `0, 1, 2, 3, 4` (`5` nodes total) with no back-edges to non-parents $\rightarrow$ return **`true`**.

### Example 2 (Contains Cycle)
```text
n = 5, edges = [[0,1],[1,2],[2,3],[1,3],[1,4]]
```
* `edges.size() == 5 != 4` (`n - 1`), and `1-2-3-1` forms a cycle $\rightarrow$ return **`false`**.

---

## 4. C++ Code Solutions

### Approach 1: Edge Count + BFS / DFS Connectivity
```cpp
#include <vector>
#include <queue>
using namespace std;

class Solution {
public:
    bool validTree(int n, vector<vector<int>>& edges) {
        if (static_cast<int>(edges.size()) != n - 1) {
            return false;
        }

        vector<vector<int>> adj(n);
        for (const auto& e : edges) {
            adj[e[0]].push_back(e[1]);
            adj[e[1]].push_back(e[0]);
        }

        vector<bool> visited(n, false);
        queue<int> q;
        visited[0] = true;
        q.push(0);
        int visitedCount = 1;

        while (!q.empty()) {
            int u = q.front();
            q.pop();

            for (int v : adj[u]) {
                if (!visited[v]) {
                    visited[v] = true;
                    ++visitedCount;
                    q.push(v);
                }
            }
        }

        return visitedCount == n;
    }
};
```

### Approach 2: Disjoint Set Union (Union-Find)
```cpp
#include <vector>
using namespace std;

class SolutionDSU {
public:
    int find(int x, vector<int>& parent) {
        if (parent[x] == x) return x;
        return parent[x] = find(parent[x], parent);
    }

    bool validTree(int n, vector<vector<int>>& edges) {
        if (static_cast<int>(edges.size()) != n - 1) {
            return false;
        }

        vector<int> parent(n);
        for (int i = 0; i < n; ++i) parent[i] = i;

        for (const auto& e : edges) {
            int rootA = find(e[0], parent);
            int rootB = find(e[1], parent);
            if (rootA == rootB) {
                return false; // Cycle detected
            }
            parent[rootB] = rootA;
        }

        return true;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **`if (edges.size() != n - 1) return false;`:** A tree on `n` vertices always has **exact `n - 1` edges**. Fewer edges mean disconnected components; more edges mean at least one cycle.
* **`visitedCount == n`:** Because the graph is undirected and has `n - 1` edges, being connected (`visitedCount == n`) guarantees zero cycles.

---

## 6. Key Intuition & Complexity

### Key Intuition
* An undirected graph with `n` nodes and `n - 1` edges is a tree **if and only if** it is connected (or equivalently, acyclic).

### Complexity Analysis
* **Time Complexity:** $O(V + E)$ for BFS/DFS (or $O(E \cdot \alpha(V))$ for DSU).
* **Space Complexity:** $O(V + E)$ for adjacency list and queue (or $O(V)$ for DSU `parent`).

---

## 7. Common Mistakes to Avoid
* **Checking only `edges.size() == n - 1` without checking connectivity:** Two disconnected components (e.g., a triangle on 3 nodes plus an isolated edge on 2 nodes = 4 edges for 5 nodes? No, a triangle + separate edge is 4 edges on 5 nodes, or a 4-cycle + isolated node `5` has 4 edges on 5 nodes and is *not* connected!). Always verify connectivity as well.
* **Flagging `v == parent` as a cycle in undirected DFS:** In an undirected graph, every edge `u - v` appears in both `adj[u]` and `adj[v]`, so stepping back to `parent` is normal, not a cycle.

---

## 8. Follow-Up Questions
1. **What if we are given a *forest* (multiple disjoint trees) instead of a single tree?** A forest of `n` nodes and `m` edges has `n - m` connected components and no cycles (`find(a) != find(b)` for every edge).
