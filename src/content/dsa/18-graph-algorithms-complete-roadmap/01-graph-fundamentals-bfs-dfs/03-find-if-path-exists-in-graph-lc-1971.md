---
title: "Find if Path Exists in Graph – LeetCode 1971 (Easy)"
order: 1903
difficulty: Easy
subsection: "Graph Fundamentals: BFS and DFS"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Microsoft, Meta, Salesforce]
leetcode: https://leetcode.com/problems/find-if-path-exists-in-graph/
---
# Find if Path Exists in Graph – LeetCode 1971 (Easy)

* **LeetCode Link:** [LeetCode 1971 – Find if Path Exists in Graph](https://leetcode.com/problems/find-if-path-exists-in-graph/)
* **Priority:** **P1 – Must Do** *(Essential interview pattern)*
* **Topic & Difficulty:** Graph Fundamentals (Undirected Graph Reachability / BFS / DFS / DSU) — **Easy**
* **Companies:** Google, Amazon, Microsoft, Meta, Salesforce

---

## 1. Topic Explanation: Building an Adjacency List from Edge Lists
Interview problems frequently give `n` vertices (`0` to `n - 1`) and a list of undirected `edges` (`[u, v]`). Because an edge `[u, v]` in an undirected graph goes **both ways**, we add `v` to `adj[u]` **and** `u` to `adj[v]`.

Once the adjacency list is built, checking whether `destination` is reachable from `source` is a single BFS, DFS, or Disjoint Set Union (`find(source) == find(destination)`) query.

---

## 2. Problem Explanation
There is a bidirectional (undirected) graph with `n` vertices numbered from `0` to `n - 1`. You are given a 2D integer array `edges` where each `edges[i] = [ui, vi]` denotes a bidirectional edge between vertex `ui` and vertex `vi`.

Given `source` and `destination`, return `true` if there is a **valid path** from `source` to `destination`, or `false` otherwise.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1 (Path Exists)
```text
n = 3, edges = [[0,1],[1,2],[2,0]], source = 0, destination = 2
```
* Direct edge `0 -> 2` (and also path `0 -> 1 -> 2`) exists $\rightarrow$ **`true`**.

### Example 2 (Disconnected Components)
```text
n = 6, edges = [[0,1],[0,2],[3,5],[5,4],[4,3]], source = 0, destination = 5
```
* Component 1 contains `{0, 1, 2}`.
* Component 2 contains `{3, 4, 5}`.
* No edge bridges `{0, 1, 2}` and `{3, 4, 5}` $\rightarrow$ **`false`**.

#### Step-by-Step BFS Dry Run on Example 2
Start at `source = 0`, target `destination = 5`:
1. `visited[0] = true`, `q = [0]`
2. Pop `0` → push `1, 2` (`visited[1] = visited[2] = true`), `q = [1, 2]`
3. Pop `1` → neighbor `0` already visited
4. Pop `2` → neighbor `0` already visited
5. Queue empty; `5` was never reached → return **`false`**.

---

## 4. C++ Code Solutions

### Approach 1: Breadth-First Search (BFS) with Early Exit
```cpp
#include <vector>
#include <queue>
using namespace std;

class Solution {
public:
    bool validPath(int n, vector<vector<int>>& edges, int source, int destination) {
        if (source == destination) return true;

        vector<vector<int>> adj(n);
        for (const auto& e : edges) {
            adj[e[0]].push_back(e[1]);
            adj[e[1]].push_back(e[0]);
        }

        vector<bool> visited(n, false);
        queue<int> q;
        visited[source] = true;
        q.push(source);

        while (!q.empty()) {
            int u = q.front();
            q.pop();

            for (int v : adj[u]) {
                if (v == destination) return true;
                if (!visited[v]) {
                    visited[v] = true;
                    q.push(v);
                }
            }
        }

        return false;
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

    void unite(int a, int b, vector<int>& parent, vector<int>& rank) {
        a = find(a, parent);
        b = find(b, parent);
        if (a == b) return;
        if (rank[a] < rank[b]) swap(a, b);
        parent[b] = a;
        if (rank[a] == rank[b]) ++rank[a];
    }

    bool validPath(int n, vector<vector<int>>& edges, int source, int destination) {
        if (source == destination) return true;
        vector<int> parent(n), rank(n, 0);
        for (int i = 0; i < n; ++i) parent[i] = i;

        for (const auto& e : edges) {
            unite(e[0], e[1], parent, rank);
        }
        return find(source, parent) == find(destination, parent);
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **`if (source == destination) return true;`:** Handles the trivial zero-edge path immediately.
* **Bidirectional adjacency list:** For each `[u, v]` in `edges`, adding both `adj[u].push_back(v)` and `adj[v].push_back(u)` models an undirected edge.
* **Early return on `v == destination`:** As soon as `destination` is discovered as an unvisited neighbor, we immediately return `true` without exploring the rest of the component.

---

## 6. Key Intuition & Complexity

### Key Intuition
* Two vertices have a path between them in an undirected graph **if and only if** they belong to the same connected component.

### Complexity Analysis
* **Time Complexity:** $O(V + E)$ for BFS/DFS (building the adjacency list takes $O(V + E)$ and traversal visits each vertex and edge at most once/twice); $O(E \cdot \alpha(V))$ for DSU.
* **Space Complexity:** $O(V + E)$ for the adjacency list + `visited` + queue; $O(V)$ for DSU arrays.

---

## 7. Common Mistakes to Avoid
* **Adding only one direction (`adj[u].push_back(v)`) for an undirected graph:** Cuts off valid reverse paths.
* **Forgetting `source == destination`:** Works even without it if `source` is pushed, or returns `true` right away if checked upfront.
* **Using recursive DFS on very large graphs ($n \sim 2 \times 10^5$):** Deep chains can cause stack overflow; BFS or DSU avoids deep call stacks.

---

## 8. Follow-Up Questions
1. **What if you have $10^5$ dynamic queries of `(source, destination)` while edges are only added?** Build DSU once in $O(E \cdot \alpha(V))$ and answer each query in $O(\alpha(V))$.
2. **How would you reconstruct and return one valid path from `source` to `destination`?** Store a `parent[v] = u` array when discovering `v` from `u`, then walk backwards from `destination` to `source` and reverse.
3. **What if each edge has a weight and you need the minimum-weight path or max-min bottleneck path?** Use Dijkstra / binary search + BFS / Kruskal's DSU.
