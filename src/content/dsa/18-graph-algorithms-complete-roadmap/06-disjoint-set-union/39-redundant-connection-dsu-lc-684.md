---
title: "Redundant Connection (Disjoint Set Union) – LeetCode 684 (Medium)"
order: 2439
difficulty: Medium
subsection: "Disjoint Set Union (Union-Find)"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Apple, Bloomberg, Uber]
leetcode: https://leetcode.com/problems/redundant-connection/
---
# Redundant Connection (Disjoint Set Union) – LeetCode 684 (Medium)

* **LeetCode Link:** [LeetCode 684 – Redundant Connection](https://leetcode.com/problems/redundant-connection/)
* **Priority:** **P1 – Must Do** *(Essential interview pattern)*
* **Topic & Difficulty:** Disjoint Set Union (Cycle Detection via Union-Find) — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft, Apple, Bloomberg, Uber

---

## 1. Topic Explanation: Cycle Detection via Disjoint Sets
*(Included in Section 6 as a core DSU cycle-detection pattern.)*

In an undirected graph built edge-by-edge from `edges`:
* If edge `[u, v]` connects two vertices with `find(u) != find(v)`, they belong to different components, so unioning them keeps the graph acyclic.
* If edge `[u, v]` has **`find(u) == find(v)`**, a path between `u` and `v` **already exists**, so adding edge `[u, v]` creates a cycle immediately.

---

## 2. Problem Explanation
Given a graph that started as a tree on `n` nodes (`1 .. n`) with one extra edge added (`edges` has length `n`), return the edge `[ai, bi]` that creates a cycle (if multiple answers exist, return the one appearing last in `edges`).

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
edges = [[1,2],[2,3],[3,4],[1,4],[1,5]]
```
* `[1,2]`, `[2,3]`, `[3,4]` unite `{1,2,3,4}`.
* `[1,4]` sees `find(1) == find(4)` $\rightarrow$ cycle edge found! Return **`[1,4]`**.

---

## 4. C++ Code Solution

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
            int pu = find(u, parent);
            int pv = find(v, parent);

            if (pu == pv) {
                return {u, v};
            }

            if (rank[pu] < rank[pv]) swap(pu, pv);
            parent[pv] = pu;
            if (rank[pu] == rank[pv]) ++rank[pu];
        }

        return {};
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **`pu == pv` check before merging:** Immediately spots the edge whose endpoints are already connected.
* **Union by rank + path compression:** Keeps trees shallow so every `find` and `unite` runs in near-constant amortized time.

---

## 6. Key Intuition & Complexity

### Key Intuition
* An edge forms a cycle in an undirected graph **if and only if** both of its endpoints already share the same DSU root.

### Complexity Analysis
* **Time Complexity:** $O(N \cdot \alpha(N)) \approx O(N)$.
* **Space Complexity:** $O(N)$.

---

## 7. Common Mistakes to Avoid
* **Indexing `0 .. n - 1` when nodes are `1 .. n`:** Always size arrays to `n + 1` and start at `1`.

---

## 8. Follow-Up Questions
1. **What if we want to know the *size* of the cycle formed when `pu == pv`?** Maintain component sizes or perform BFS/DFS from `u` to `v` before adding `[u, v]` to recover the exact cycle path.
