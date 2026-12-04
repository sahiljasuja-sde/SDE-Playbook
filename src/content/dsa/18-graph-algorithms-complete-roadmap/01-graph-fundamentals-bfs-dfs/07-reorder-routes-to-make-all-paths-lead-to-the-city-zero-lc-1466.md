---
title: "Reorder Routes to Make All Paths Lead to the City Zero – LeetCode 1466 (Medium)"
order: 1907
difficulty: Medium
subsection: "Graph Fundamentals: BFS and DFS"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Microsoft, Meta, Uber]
leetcode: https://leetcode.com/problems/reorder-routes-to-make-all-paths-lead-to-the-city-zero/
---
# Reorder Routes to Make All Paths Lead to the City Zero – LeetCode 1466 (Medium)

* **LeetCode Link:** [LeetCode 1466 – Reorder Routes to Make All Paths Lead to the City Zero](https://leetcode.com/problems/reorder-routes-to-make-all-paths-lead-to-the-city-zero/)
* **Priority:** **P2 – Important** *(Common variation & deeper understanding)*
* **Topic & Difficulty:** Graph Fundamentals (Tree Traversal / Directed Edge Orientation) — **Medium**
* **Companies:** Google, Amazon, Microsoft, Meta, Uber

---

## 1. Topic Explanation: Undirected Skeleton Traversal on a Directed Tree
You are given `n` cities and `n - 1` directed roads whose underlying undirected graph is a **tree** (connected, acyclic).

Because every city in a tree has a **unique simple path** to city `0`, we can traverse outward from city `0` along the **undirected skeleton** while storing the original edge direction:
* Original edge `u -> v` gets stored as `(v, cost = 1)` in `adj[u]` (if we walk *away* from `0` along `u -> v`, that road points away from `0` and **must be reversed**, costing `+1`).
* Reverse edge `v -> u` gets stored as `(u, cost = 0)` in `adj[v]` (walking from `v` to `u` away from `0` means the original road `u -> v` already points *toward* `0`, costing `0`).

---

## 2. Problem Explanation
There are `n` cities numbered from `0` to `n - 1` and `n - 1` one-way roads such that there is only one way to travel between two different cities (the roads form a tree if directions are ignored).

Each road `connections[i] = [a, b]` represents a directed road from city `a` to city `b`. Return the **minimum number of edges changed** so that every city can reach city `0`.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
n = 6, connections = [[0,1],[1,3],[2,3],[4,0],[4,5]]
```
* Start outward traversal from city `0`:
  * `0 -> 1` is oriented `0 -> 1` (away from `0`) $\rightarrow$ **must reverse** (`+1`).
  * From `1`, neighbor `3` has road `1 -> 3` (away from `0`) $\rightarrow$ **must reverse** (`+1`).
  * From `3`, neighbor `2` has road `2 -> 3` (already toward `3` $\to 1 \to 0$) $\rightarrow$ keep (`+0`).
  * From `0`, neighbor `4` has road `4 -> 0` (already toward `0`) $\rightarrow$ keep (`+0`).
  * From `4`, neighbor `5` has road `4 -> 5` (away from `0`) $\rightarrow$ **must reverse** (`+1`).
* Total reversals = `1 + 1 + 0 + 0 + 1` = **`3`**.

---

## 4. C++ Code Solutions

### Approach 1: DFS From City 0
```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int dfs(int node, int parent, const vector<vector<pair<int, int>>>& adj) {
        int reversals = 0;
        for (const auto& [neighbour, needsReverse] : adj[node]) {
            if (neighbour == parent) continue;
            reversals += needsReverse + dfs(neighbour, node, adj);
        }
        return reversals;
    }

    int minReorder(int n, vector<vector<int>>& connections) {
        vector<vector<pair<int, int>>> adj(n);
        for (const auto& e : connections) {
            int u = e[0], v = e[1];
            adj[u].push_back({v, 1}); // Original direction u -> v points away from 0
            adj[v].push_back({u, 0}); // Reverse direction v -> u means u -> v already points toward 0
        }
        return dfs(0, -1, adj);
    }
};
```

### Approach 2: BFS From City 0
```cpp
#include <vector>
#include <queue>
using namespace std;

class SolutionBFS {
public:
    int minReorder(int n, vector<vector<int>>& connections) {
        vector<vector<pair<int, int>>> adj(n);
        for (const auto& e : connections) {
            adj[e[0]].push_back({e[1], 1});
            adj[e[1]].push_back({e[0], 0});
        }

        vector<bool> visited(n, false);
        queue<int> q;
        visited[0] = true;
        q.push(0);

        int reversals = 0;
        while (!q.empty()) {
            int u = q.front();
            q.pop();

            for (const auto& [v, cost] : adj[u]) {
                if (!visited[v]) {
                    visited[v] = true;
                    reversals += cost;
                    q.push(v);
                }
            }
        }
        return reversals;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **`adj[u].push_back({v, 1})` & `adj[v].push_back({u, 0})`:** Encodes both traversal directions of the tree edge while remembering which direction was the original one-way road.
* **`if (neighbour == parent) continue;`:** Since the underlying undirected graph is a tree, passing `parent` avoids revisiting the parent node without needing a separate `visited` array in DFS.
* **Accumulating `needsReverse`:** Every edge traversed away from root `0` is visited once, so summing `needsReverse` counts the exact number of roads originally pointing away from `0`.

---

## 6. Key Intuition & Complexity

### Key Intuition
* In a tree rooted at `0`, every node can reach `0` **if and only if** every tree edge is oriented from child to parent (toward `0`).

### Complexity Analysis
* **Time Complexity:** $O(n)$ — builds `2(n - 1)` adjacency entries and visits each of the `n` nodes once.
* **Space Complexity:** $O(n)$ for the adjacency list and recursion stack / queue.

---

## 7. Common Mistakes to Avoid
* **Only adding `adj[u].push_back(v)`:** If a road already points `4 -> 0`, starting at `0` wouldn't be able to reach `4` and its subtree (`5`) unless reverse edges (`cost = 0`) are included.
* **Forgetting `neighbour == parent` or `visited`:** Causes infinite back-and-forth recursion between adjacent tree nodes.

---

## 8. Follow-Up Questions
1. **What if we want the minimum reversals to reach city `i` for *every* possible root city `i = 0 .. n - 1`? (LeetCode 2858)** Use **re-rooting DP**: compute `ans[0]` in one DFS, then when shifting root from `u` to neighbor `v`, `ans[v] = ans[u] + (edge u->v ? -1 : +1)`.
2. **What if the graph has cycles instead of being a tree ($m \ge n$ edges)?** Use 0-1 BFS from `0` on the reversed graph (`v -> u` with cost `0`, `u -> v` with cost `1`) to find minimum edge reversals needed for any target city.
