---
title: "Critical Connections in a Network – LeetCode 1192 (Hard)"
order: 2755
difficulty: Hard
subsection: "Advanced Graph Algorithms"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Bloomberg, Uber, Apple]
leetcode: https://leetcode.com/problems/critical-connections-in-a-network/
---
# Critical Connections in a Network – LeetCode 1192 (Hard)

* **LeetCode Link:** [LeetCode 1192 – Critical Connections in a Network](https://leetcode.com/problems/critical-connections-in-a-network/)
* **Priority:** **P2 – Important** *(Common variation & deeper understanding)*
* **Topic & Difficulty:** Advanced Graph Algorithms (Tarjan's Bridge-Finding Algorithm: `disc` & `low` Link Values) — **Hard**
* **Companies:** Google, Amazon, Meta, Microsoft, Bloomberg, Uber, Apple

---

## 1. Topic Explanation: Bridges & Tarjan's Low-Link Algorithm
In an undirected graph, a **critical connection (bridge)** is an edge `(u, v)` whose removal **increases the number of connected components** (disconnects a connected component). An edge lies in a cycle if and only if it is **not** a bridge.

**Tarjan's Bridge Algorithm** runs a single DFS and tracks two arrays of size `n`:
* `disc[u]`: discovery timestamp (step number) when `u` is first visited.
* `low[u]`: earliest discovery time reachable from `u`'s DFS subtree using **at most one back-edge** (not traversing back through the immediate `parent` edge).

For an edge `u -> v` (where `v != parent`):
1. If `v` is unvisited: recurse `dfs(v, u)`, update `low[u] = min(low[u], low[v])`, and check the **bridge condition**:
   `if (low[v] > disc[u])` $\rightarrow$ **`(u, v)` is a bridge!** (`v` and its subtree have no back-edge reaching `u` or any ancestor above `u`).
2. If `v` is already visited (`v != parent`): update `low[u] = min(low[u], disc[v])`.

---

## 2. Problem Explanation
There are `n` servers numbered from `0` to `n - 1` connected by undirected server-to-server `connections` forming a network where `connections[i] = [ai, bi]` represents a connection between servers `ai` and `bi`. Any server can reach other servers directly or indirectly through the network.

A **critical connection** is a connection that, if removed, will make some servers unable to reach some other servers. Return **all critical connections** in the network in any order.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
n = 4, connections = [[0,1],[1,2],[2,0],[1,3]]
```
* Servers `0, 1, 2` form a 3-cycle (`0 - 1 - 2 - 0`) $\rightarrow$ removing any edge inside this cycle still keeps `0, 1, 2` connected.
* Edge `[1, 3]` connects `1` to leaf `3`: `low[3] = 4 > disc[1] = 2` $\rightarrow$ **`[1, 3]` is a critical connection**!

---

## 4. C++ Code Solution

```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
public:
    void dfs(int u, int parent, int& timer,
             const vector<vector<int>>& adj,
             vector<int>& disc, vector<int>& low,
             vector<vector<int>>& bridges) {
        disc[u] = low[u] = ++timer;

        for (int v : adj[u]) {
            if (v == parent) continue;

            if (disc[v] == 0) {
                dfs(v, u, timer, adj, disc, low, bridges);
                low[u] = min(low[u], low[v]);

                if (low[v] > disc[u]) {
                    bridges.push_back({u, v});
                }
            } else {
                low[u] = min(low[u], disc[v]);
            }
        }
    }

    vector<vector<int>> criticalConnections(int n, vector<vector<int>>& connections) {
        vector<vector<int>> adj(n);
        for (const auto& c : connections) {
            adj[c[0]].push_back(c[1]);
            adj[c[1]].push_back(c[0]);
        }

        vector<int> disc(n, 0), low(n, 0);
        vector<vector<int>> bridges;
        int timer = 0;

        for (int i = 0; i < n; ++i) {
            if (disc[i] == 0) {
                dfs(i, -1, timer, adj, disc, low, bridges);
            }
        }

        return bridges;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **`if (v == parent) continue;`:** Ignores the undirected parent edge we just arrived from so it isn't mistaken for a cycle back-edge.
* **`low[u] = min(low[u], low[v]);`:** Propagates the highest ancestor (smallest discovery time) reachable from child `v`'s subtree back up to `u`.
* **`if (low[v] > disc[u])`:** Strict `>` (not `>=`) is crucial for **bridges**—if `low[v] == disc[u]`, there is a back-edge reaching `u` itself, meaning `(u, v)` is part of a cycle and **not** a bridge.

---

## 6. Key Intuition & Complexity

### Key Intuition
* An edge `(u, v)` in a DFS spanning tree is a bridge **if and only if** no vertex in `v`'s subtree has a back-edge to `u` or any proper ancestor of `u` (`low[v] > disc[u]`).

### Complexity Analysis
* **Time Complexity:** $O(V + E)$ — single DFS visits each vertex and traverses each undirected edge twice.
* **Space Complexity:** $O(V + E)$ for `adj`, `disc`, `low`, and the recursion call stack.

---

## 7. Common Mistakes to Avoid
* **Using `low[v] >= disc[u]` instead of `low[v] > disc[u]`:** `low[v] == disc[u]` means `v` can reach `u` directly, so `(u, v)` is in a cycle and not a bridge.
* **Not skipping `v == parent`:** Sets `low[u]` to `disc[parent]` on every edge, hiding every bridge!

---

## 8. Follow-Up Questions
1. **How does Tarjan's bridge condition differ from finding *articulation points (cut vertices)*?** For an articulation point `u`, the condition is `low[v] >= disc[u]` (for non-root `u`, or having $\ge 2$ DFS children for the root).
