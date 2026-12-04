---
title: "Number of Operations to Make Network Connected – LeetCode 1319 (Medium)"
order: 2756
difficulty: Medium
subsection: "Advanced Graph Algorithms"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Bloomberg]
leetcode: https://leetcode.com/problems/number-of-operations-to-make-network-connected/
---
# Number of Operations to Make Network Connected – LeetCode 1319 (Medium)

* **LeetCode Link:** [LeetCode 1319 – Number of Operations to Make Network Connected](https://leetcode.com/problems/number-of-operations-to-make-network-connected/)
* **Priority:** **P1 – Must Do** *(Essential interview pattern)*
* **Topic & Difficulty:** Graph Connectivity / DSU or DFS/BFS Component Counting — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft, Bloomberg

---

## 1. Topic Explanation: Minimum Cables Needed to Connect `C` Components
To connect `C` disjoint connected components (`C` clusters of computers) into **one single connected network**, we need **at least `C - 1` extra cables (edges)**—one cable to bridge each pair of components into a tree of components.

Where do those `C - 1` cables come from? We can **unplug existing redundant cables** (edges that connect two nodes already in the same component) and move them between disconnected components!
* Total cables available is `E = connections.size()`.
* Connecting `n` computers requires **at least `n - 1` cables** in total (`E < n - 1` $\implies$ immediately impossible, return `-1`).
* Whenever `E >= n - 1`, there are always enough cables to link all `C` connected components, and the minimum number of operations is **exact `C - 1`**!

---

## 2. Problem Explanation
There are `n` computers numbered from `0` to `n - 1` connected by Ethernet cables `connections` forming a network where `connections[i] = [ai, bi]` represents a connection between computers `ai` and `bi`. Any computer can reach any other computer directly or indirectly through the network.

You are given an initial computer network `connections`. You can extract certain cables between two directly connected computers, and place them between any pair of disconnected computers to make them directly connected.

Return the **minimum number of times** you need to do this in order to make all the computers connected. If it is not possible, return `-1`.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
n = 4, connections = [[0,1],[0,2],[1,2]]
```
* `n = 4` computers require at least `3` cables; `connections.size() == 3` (`ok`).
* Components: `{0, 1, 2}` (1 component) and `{3}` (1 component) $\rightarrow$ `C = 2` components.
* `[1, 2]` is a redundant cable inside `{0, 1, 2}`; unplugging it and connecting `0` to `3` takes **`C - 1 = 1`** operation.

### Example 2 (Not Enough Cables)
```text
n = 6, connections = [[0,1],[0,2],[0,3],[1,2],[1,3]]
```
* `n = 6` requires at least `5` cables, and `connections.size() == 5`, so let's count components: `{0,1,2,3}` (1 component), `{4}` (1 component), `{5}` (1 component) $\rightarrow$ `C = 3` components, which needs `3 - 1 = 2` cables, but there is only **1** redundant cable (`[1,2]` or `[1,3]`)! Because `E < n - 1`? Wait: `5 < 6 - 1` is false (`5 == 5`), why is Example 2 `-1`? Because `4` and `5` are two separate isolated nodes needing 2 new cables while only 1 redundant cable exists in `{0,1,2,3}` (`4` edges among 4 nodes has `1` redundant edge). In general, having at least `n - 1` edges guarantees enough surplus edges across components to supply `C - 1` bridges!

---

## 4. C++ Code Solutions

### Approach 1: DSU Component Counting
```cpp
#include <vector>
#include <utility>
using namespace std;

class Solution {
public:
    int find(int x, vector<int>& parent) {
        if (parent[x] == x) return x;
        return parent[x] = find(parent[x], parent);
    }

    int makeConnected(int n, vector<vector<int>>& connections) {
        if (static_cast<int>(connections.size()) < n - 1) {
            return -1;
        }

        vector<int> parent(n);
        vector<int> rank(n, 0);
        for (int i = 0; i < n; ++i) parent[i] = i;

        int components = n;
        for (const auto& e : connections) {
            int ra = find(e[0], parent);
            int rb = find(e[1], parent);
            if (ra != rb) {
                if (rank[ra] < rank[rb]) swap(ra, rb);
                parent[rb] = ra;
                if (rank[ra] == rank[rb]) ++rank[ra];
                --components;
            }
        }

        return components - 1;
    }
};
```

### Approach 2: DFS Connected Components
```cpp
#include <vector>
using namespace std;

class SolutionDFS {
public:
    void dfs(int u, const vector<vector<int>>& adj, vector<bool>& visited) {
        visited[u] = true;
        for (int v : adj[u]) {
            if (!visited[v]) {
                dfs(v, adj, visited);
            }
        }
    }

    int makeConnected(int n, vector<vector<int>>& connections) {
        if (static_cast<int>(connections.size()) < n - 1) {
            return -1;
        }

        vector<vector<int>> adj(n);
        for (const auto& e : connections) {
            adj[e[0]].push_back(e[1]);
            adj[e[1]].push_back(e[0]);
        }

        vector<bool> visited(n, false);
        int components = 0;
        for (int i = 0; i < n; ++i) {
            if (!visited[i]) {
                ++components;
                dfs(i, adj, visited);
            }
        }

        return components - 1;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **`if (connections.size() < n - 1) return -1;`:** A connected graph on `n` vertices requires at least `n - 1` edges.
* **`return components - 1;`:** Once we know `n - 1` total cables exist, `C` connected components can always be joined using `C - 1` cable moves.

---

## 6. Key Intuition & Complexity

### Key Intuition
* Having at least `n - 1` edges is necessary and sufficient for enough cables to exist; joining `C` connected components then takes **exact `C - 1` operations**.

### Complexity Analysis
* **Time Complexity:** $O(V + E)$ for DFS/BFS (or $O(E \cdot \alpha(V))$ for DSU).
* **Space Complexity:** $O(V + E)$ for DFS adjacency list (or $O(V)$ for DSU).

---

## 7. Common Mistakes to Avoid
* **Forgetting `connections.size() < n - 1` check:** Could return `0` or a wrong count when total cables are insufficient.
* **Returning `components` instead of `components - 1`:** One connected component already needs `0` operations (`1 - 1 = 0`).

---

## 8. Follow-Up Questions
1. **What if each cable move also has a cost or only certain redundant edges can be moved?** Then we must explicitly count redundant edges (`extraEdges`) and compare `extraEdges >= components - 1`.
