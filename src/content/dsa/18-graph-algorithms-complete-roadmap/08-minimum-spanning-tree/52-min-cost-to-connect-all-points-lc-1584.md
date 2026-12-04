---
title: "Min Cost to Connect All Points – LeetCode 1584 (Medium)"
order: 2652
difficulty: Medium
subsection: "Minimum Spanning Tree"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Uber, Apple]
leetcode: https://leetcode.com/problems/min-cost-to-connect-all-points/
---
# Min Cost to Connect All Points – LeetCode 1584 (Medium)

* **LeetCode Link:** [LeetCode 1584 – Min Cost to Connect All Points](https://leetcode.com/problems/min-cost-to-connect-all-points/)
* **Priority:** **P1 – Must Do** *(Essential interview pattern)*
* **Topic & Difficulty:** Minimum Spanning Tree (Prim's Algorithm / Kruskal's Algorithm on Complete Graph) — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft, Uber, Apple

---

## 1. Topic Explanation: Minimum Spanning Tree (MST) on Coordinate Points
Given `n` points `(x_i, y_i)` in 2D space, any two points `i` and `j` have an undirected edge with **Manhattan distance** weight:
`dist(i, j) = |x_i - x_j| + |y_i - y_j|`.

Connecting all `n` points with minimum total weight and no cycles is the **Minimum Spanning Tree (MST)** of a complete weighted undirected graph on `n` vertices (`n * (n - 1) / 2` edges):
* **Prim's Algorithm:** Grow one tree starting from node `0` using a min-heap `{edgeWeight, nextNode}`. Pop the cheapest edge leading to an unvisited node `v`, add `edgeWeight` to `mstCost`, mark `v` visited, and push edges from `v` to remaining unvisited nodes. Runs in **$O(n^2 \log n)$** (or **$O(n^2)$** without a heap).

---

## 2. Problem Explanation
You are given an array `points` representing integer coordinates of some points on a 2D-plane, where `points[i] = [xi, yi]`.

The cost of connecting two points `[xi, yi]` and `[xj, yj]` is the **manhattan distance** between them: `|xi - xj| + |yi - yj|`, where `|val|` denotes the absolute value of `val`.

Return the **minimum cost** to make all points connected. All points are connected if there is **exactly one simple path** between any two points.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
points = [[0,0],[2,2],[3,10],[5,2],[7,0]]
```
* Starting at `(0,0)`:
  * Nearest unvisited point is `(2,2)` with cost `|2-0| + |2-0| = 4`.
  * From `(2,2)`, nearest unvisited point is `(5,2)` with cost `|5-2| + |2-2| = 3`.
  * From `(5,2)`, nearest unvisited point is `(7,0)` with cost `|7-5| + |0-2| = 4`.
  * To connect `(3,10)`, closest already-in-MST point is `(2,2)` with cost `|3-2| + |10-2| = 9`.
* Total MST cost = `4 + 3 + 4 + 9` = **`20`**.

---

## 4. C++ Code Solutions

### Approach 1: Prim's Algorithm with Min-Heap
```cpp
#include <vector>
#include <queue>
#include <cmath>
#include <utility>
using namespace std;

class Solution {
public:
    int minCostConnectPoints(vector<vector<int>>& points) {
        int n = static_cast<int>(points.size());
        using Edge = pair<int, int>; // {cost, pointIndex}

        priority_queue<Edge, vector<Edge>, greater<Edge>> minHeap;
        vector<bool> inMST(n, false);

        minHeap.push({0, 0});
        int totalCost = 0;
        int nodesConnected = 0;

        while (!minHeap.empty() && nodesConnected < n) {
            auto [cost, u] = minHeap.top();
            minHeap.pop();

            if (inMST[u]) continue;
            inMST[u] = true;
            totalCost += cost;
            ++nodesConnected;

            for (int v = 0; v < n; ++v) {
                if (!inMST[v]) {
                    int dist = abs(points[u][0] - points[v][0]) +
                               abs(points[u][1] - points[v][1]);
                    minHeap.push({dist, v});
                }
            }
        }

        return totalCost;
    }
};
```

### Approach 2: Kruskal's Algorithm with DSU
```cpp
#include <vector>
#include <tuple>
#include <algorithm>
#include <cmath>
using namespace std;

class SolutionKruskal {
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

    int minCostConnectPoints(vector<vector<int>>& points) {
        int n = static_cast<int>(points.size());
        vector<tuple<int, int, int>> edges;
        edges.reserve(n * (n - 1) / 2);

        for (int i = 0; i < n; ++i) {
            for (int j = i + 1; j < n; ++j) {
                int w = abs(points[i][0] - points[j][0]) +
                        abs(points[i][1] - points[j][1]);
                edges.push_back({w, i, j});
            }
        }

        sort(edges.begin(), edges.end());

        vector<int> parent(n);
        vector<int> rank(n, 0);
        for (int i = 0; i < n; ++i) parent[i] = i;

        int totalCost = 0;
        int edgesUsed = 0;

        for (const auto& [w, u, v] : edges) {
            if (unite(u, v, parent, rank)) {
                totalCost += w;
                if (++edgesUsed == n - 1) break;
            }
        }

        return totalCost;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **`if (inMST[u]) continue;` (Prim's):** Ensures each point `u` is added to the spanning tree at most once via its cheapest incoming edge from the current tree.
* **`if (++edgesUsed == n - 1) break;` (Kruskal's):** An MST on `n` vertices always contains **exact `n - 1` edges**, so we can stop as soon as `n - 1` edges are accepted.

---

## 6. Key Intuition & Complexity

### Key Intuition
* Because any two points can be connected, the minimum connection cost is the **Minimum Spanning Tree** weight over all point pairs with Manhattan distance as edge weight.

### Complexity Analysis
* **Time Complexity:** $O(n^2 \log n)$ for Prim's with a min-heap; $O(n^2 \log n)$ for Kruskal's due to sorting up to $\binom{n}{2}$ edges.
* **Space Complexity:** $O(n^2)$ for Kruskal's edge list (or $O(n)$ for `inMST` + heap in Prim's).

---

## 7. Common Mistakes to Avoid
* **Using Euclidean distance instead of Manhattan distance (`abs(x1-x2) + abs(y1-y2)`):** Violates the problem's cost definition.
* **Not checking `if (inMST[u]) continue;` in Prim's:** Double-counts nodes and inflates `totalCost`.

---

## 8. Follow-Up Questions
1. **Can Prim's run in $O(n^2)$ time without a heap on a dense complete graph?** Yes—maintain a `minDist[v]` array of size `n`, pick the unvisited `u` with minimum `minDist[u]` in $O(n)$ per step across `n` steps, and relax `minDist[v]` in $O(n)$.
