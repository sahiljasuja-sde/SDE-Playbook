---
title: "Find Critical and Pseudo-Critical Edges in Minimum Spanning Tree – LeetCode 1489 (Hard)"
order: 2653
difficulty: Hard
subsection: "Minimum Spanning Tree"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, ByteDance]
leetcode: https://leetcode.com/problems/find-critical-and-pseudo-critical-edges-in-mst/
---
# Find Critical and Pseudo-Critical Edges in Minimum Spanning Tree – LeetCode 1489 (Hard)

* **LeetCode Link:** [LeetCode 1489 – Find Critical and Pseudo-Critical Edges in Minimum Spanning Tree](https://leetcode.com/problems/find-critical-and-pseudo-critical-edges-in-mst/)
* **Priority:** **P2 – Important** *(Common variation & deeper understanding)*
* **Topic & Difficulty:** Minimum Spanning Tree Edge Classification (Kruskal's + DSU) — **Hard**
* **Companies:** Google, Amazon, Meta, Microsoft, ByteDance

---

## 1. Topic Explanation: Critical vs. Pseudo-Critical MST Edges
Let `mstWeight` be the weight of a Minimum Spanning Tree of the connected graph (`n` vertices, `edges` where `edges[i] = [u, v, w]`):
1. **Critical Edge:** Removing edge `e` (or skipping `e` during Kruskal's) either **disconnects the graph** or forces the resulting spanning tree weight to be **strictly greater than `mstWeight`**. Every MST must include this edge.
2. **Pseudo-Critical Edge:** Edge `e` is **not critical**, yet **appears in at least one valid MST** of total weight `mstWeight`. We test whether edge `e` can be part of *some* MST by **forcing `e` into the MST first** (uniting `u` and `v`, adding `w` to weight, counting `1` edge), then running Kruskal's on the remaining edges: if the resulting spanning tree is connected and has total weight `== mstWeight`, then `e` is **pseudo-critical**!

---

## 2. Problem Explanation
Given a weighted undirected connected graph with `n` vertices numbered from `0` to `n - 1`, and an array `edges` where each element `edges[i] = [fromi, toi, weighti]` represents a bidirectional and weighted edge between nodes `fromi` and `toi`, a **minimum spanning tree (MST)** is a subset of the edges of the graph that connects all vertices without any cycle and with the minimum possible total edge weight.

Find **all the critical and pseudo-critical edges** in the given graph's MST. An edge that doesn't belong to any MST is neither critical nor pseudo-critical. Return an array of two arrays where the first array is the list of **critical edge indices** and the second array is the list of **pseudo-critical edge indices** (in any order).

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
n = 5
edges = [[0,1,1],[1,2,1],[2,3,2],[0,3,2],[0,4,3],[3,4,3],[1,4,6]]
```
* Baseline `mstWeight = 7`.
* Edge `0` (`[0,1,1]`) and Edge `1` (`[1,2,1]`): excluding either raises MST weight above `7` $\rightarrow$ **critical** (`[0, 1]`).
* Edges `2, 3, 4, 5` (`[2,3,2], [0,3,2], [0,4,3], [3,4,3]`): excluding any one still allows total weight `7` via an alternate tie-weight edge, and forcing any one yields total weight `7` $\rightarrow$ **pseudo-critical** (`[2, 3, 4, 5]`).
* Edge `6` (`[1,4,6]`): forcing it never achieves total weight `7` $\rightarrow$ **neither**.

---

## 4. C++ Code Solution

```cpp
#include <vector>
#include <algorithm>
#include <utility>
using namespace std;

class DSU {
public:
    vector<int> parent, rank;
    int components;

    DSU(int n) : parent(n), rank(n, 0), components(n) {
        for (int i = 0; i < n; ++i) parent[i] = i;
    }

    int find(int x) {
        if (parent[x] == x) return x;
        return parent[x] = find(parent[x]);
    }

    bool unite(int a, int b) {
        int ra = find(a);
        int rb = find(b);
        if (ra == rb) return false;
        if (rank[ra] < rank[rb]) swap(ra, rb);
        parent[rb] = ra;
        if (rank[ra] == rank[rb]) ++rank[ra];
        --components;
        return true;
    }
};

class Solution {
public:
    struct IndexedEdge {
        int u, v, w, idx;
    };

    int buildMST(int n, const vector<IndexedEdge>& sortedEdges,
                 int skipIdx, int forceIdx, int& forcedWeight) {
        DSU dsu(n);
        int weight = 0;
        forcedWeight = 0;

        if (forceIdx != -1) {
            for (const auto& e : sortedEdges) {
                if (e.idx == forceIdx) {
                    if (dsu.unite(e.u, e.v)) {
                        weight += e.w;
                        forcedWeight = e.w;
                    }
                    break;
                }
            }
        }

        for (const auto& e : sortedEdges) {
            if (e.idx == skipIdx || e.idx == forceIdx) continue;
            if (dsu.unite(e.u, e.v)) {
                weight += e.w;
            }
        }

        return (dsu.components == 1) ? weight : 1e9;
    }

    vector<vector<int>> findCriticalAndPseudoCriticalEdges(int n, vector<vector<int>>& edges) {
        int m = static_cast<int>(edges.size());
        vector<IndexedEdge> sortedEdges;
        sortedEdges.reserve(m);
        for (int i = 0; i < m; ++i) {
            sortedEdges.push_back({edges[i][0], edges[i][1], edges[i][2], i});
        }

        sort(sortedEdges.begin(), sortedEdges.end(),
             [](const IndexedEdge& a, const IndexedEdge& b) { return a.w < b.w; });

        int dummy = 0;
        int baseWeight = buildMST(n, sortedEdges, -1, -1, dummy);

        vector<int> critical, pseudoCritical;

        for (int i = 0; i < m; ++i) {
            int wWithout = buildMST(n, sortedEdges, i, -1, dummy);
            if (wWithout > baseWeight) {
                critical.push_back(i);
            } else {
                int wWith = buildMST(n, sortedEdges, -1, i, dummy);
                if (wWith == baseWeight) {
                    pseudoCritical.push_back(i);
                }
            }
        }

        return {critical, pseudoCritical};
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **Preserving original index `idx` after sorting:** Sorting by weight `a.w < b.w` speeds up Kruskal's, while `e.idx` maps results back to the input index `0 .. m - 1`.
* **Testing `skipIdx = i` first:** If excluding edge `i` leaves the graph disconnected (`components > 1`, returning `1e9`) or increases MST weight above `baseWeight`, edge `i` is **critical**.
* **Testing `forceIdx = i` second:** If edge `i` wasn't critical and including it first still achieves `baseWeight`, edge `i` is **pseudo-critical**.

---

## 6. Key Intuition & Complexity

### Key Intuition
* An edge is **critical** iff omitting it raises MST cost (or disconnects the graph); otherwise it is **pseudo-critical** iff forcing it into Kruskal's achieves the exact baseline MST cost.

### Complexity Analysis
* **Time Complexity:** $O(E \log E + M \cdot E \cdot \alpha(V))$ where $M = E = \text{edges.size()}$ and $V = n$.
* **Space Complexity:** $O(V + E)$ for `sortedEdges` and DSU structures.

---

## 7. Common Mistakes to Avoid
* **Returning original edge indices after sorting without storing `idx`:** Sorting mutates positions, so always track `idx`.
* **Checking `forceIdx` before `critical`:** Every critical edge also produces `wWith == baseWeight`, so test `critical` first and only test `pseudoCritical` in the `else` branch.

---

## 8. Follow-Up Questions
1. **Why do we check `dsu.components == 1` inside `buildMST`?** Because skipping a bridge edge can prevent all `n` vertices from connecting into a single spanning tree.
