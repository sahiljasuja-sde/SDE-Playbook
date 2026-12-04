---
title: "Connecting Cities With Minimum Cost – LeetCode 1135 (Medium)"
order: 2654
difficulty: Medium
subsection: "Minimum Spanning Tree"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Bloomberg]
leetcode: https://leetcode.com/problems/connecting-cities-with-minimum-cost/
---
# Connecting Cities With Minimum Cost – LeetCode 1135 (Medium)

* **LeetCode Link:** [LeetCode 1135 – Connecting Cities With Minimum Cost](https://leetcode.com/problems/connecting-cities-with-minimum-cost/) *(LintCode 367 / Premium)*
* **Priority:** **P2 – Important** *(Common variation & deeper understanding)*
* **Topic & Difficulty:** Minimum Spanning Tree (Kruskal's Algorithm + DSU Connectivity Check) — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft, Bloomberg

---

## 1. Topic Explanation: Kruskal's MST with Disconnected Graph Guard
Given `n` cities (`1 .. n`) and undirected weighted roads `[u, v, cost]`, we want the **minimum total cost** to connect all `n` cities into one connected network—or `-1` if it is **impossible** to connect all `n` cities.

In **Kruskal's algorithm**:
1. Sort all edges by `cost` ascending.
2. Initialize DSU with `n` disjoint components (`components = n`).
3. For each edge `[u, v, cost]`, if `unite(u, v)` merges two distinct components, add `cost` to `totalCost` and decrement `components`.
4. After scanning edges (or as soon as `components == 1`), return `totalCost` if `components == 1`; otherwise return `-1`.

---

## 2. Problem Explanation
There are `n` cities labeled from `1` to `n`. You are given `connections`, where each `connections[i] = [city1, city2, cost]` represents the cost to connect `city1` and `city2` together with a bidirectional path.

Return the **minimum cost** so that for every pair of cities, there exists a path of connections (possibly of length `1`) that connects those two cities together. The cost is the sum of the connection costs used. If it is impossible to make all `n` cities connected, return `-1`.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
n = 3, connections = [[1,2,5],[1,3,6],[2,3,1]]
```
* Sorted edges: `[2,3,1]`, `[1,2,5]`, `[1,3,6]`.
* Pick `[2,3,1]` (`cost = 1`, `components = 2`).
* Pick `[1,2,5]` (`cost = 1 + 5 = 6`, `components = 1`).
* `[1,3,6]` connects already-connected `1` and `3` $\rightarrow$ skipped.
* All 3 cities connected with minimum cost = **`6`**.

---

## 4. C++ Code Solution

```cpp
#include <vector>
#include <algorithm>
#include <utility>
using namespace std;

class Solution {
public:
    int find(int x, vector<int>& parent) {
        if (parent[x] == x) return x;
        return parent[x] = find(parent[x], parent);
    }

    bool unite(int a, int b, vector<int>& parent, vector<int>& rank) {
        int ra = find(a, parent);
        int rb = find(b, parent);
        if (ra == rb) return false;
        if (rank[ra] < rank[rb]) swap(ra, rb);
        parent[rb] = ra;
        if (rank[ra] == rank[rb]) ++rank[ra];
        return true;
    }

    int minimumCost(int n, vector<vector<int>>& connections) {
        sort(connections.begin(), connections.end(),
             [](const vector<int>& a, const vector<int>& b) {
                 return a[2] < b[2];
             });

        vector<int> parent(n + 1);
        vector<int> rank(n + 1, 0);
        for (int i = 1; i <= n; ++i) parent[i] = i;

        int totalCost = 0;
        int components = n;

        for (const auto& conn : connections) {
            int u = conn[0];
            int v = conn[1];
            int cost = conn[2];
            if (unite(u, v, parent, rank)) {
                totalCost += cost;
                --components;
                if (components == 1) break;
            }
        }

        return (components == 1) ? totalCost : -1;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **Sorting by `conn[2]` (`cost`):** Ensures cheapest candidate edges are considered first.
* **`if (components == 1) break;`:** Once all `n` cities belong to a single connected component, remaining edges can never reduce cost further.
* **Final `(components == 1) ? totalCost : -1`:** Returns `-1` if the graph is disconnected even after examining all edges.

---

## 6. Key Intuition & Complexity

### Key Intuition
* Greedily picking the cheapest edge that joins two distinct components (Kruskal's algorithm) builds a minimum-cost spanning tree and detects impossibility whenever `components > 1` at the end.

### Complexity Analysis
* **Time Complexity:** $O(E \log E + E \cdot \alpha(V))$ where $E = \text{connections.size()}$ and $V = n$.
* **Space Complexity:** $O(V)$ for `parent` and `rank`.

---

## 7. Common Mistakes to Avoid
* **Returning `totalCost` when `components > 1`:** Must return `-1` if some cities remain isolated.
* **Using `0 .. n - 1` instead of `1 .. n`:** Cities are labeled `1` to `n`.

---

## 8. Follow-Up Questions
1. **How does Kruskal's algorithm compare with Prim's algorithm when the graph is dense ($E \approx V^2$)?** Kruskal's sorts $O(V^2)$ edges in $O(V^2 \log V)$, while Prim's with a min-heap or array can also run in $O(V^2 \log V)$ or $O(V^2)$.
