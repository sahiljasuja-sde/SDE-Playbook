---
title: "Minimum Number of Vertices to Reach All Nodes – LeetCode 1557 (Medium)"
order: 2757
difficulty: Medium
subsection: "Advanced Graph Algorithms"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Bloomberg]
leetcode: https://leetcode.com/problems/minimum-number-of-vertices-to-reach-all-nodes/
---
# Minimum Number of Vertices to Reach All Nodes – LeetCode 1557 (Medium)

* **LeetCode Link:** [LeetCode 1557 – Minimum Number of Vertices to Reach All Nodes](https://leetcode.com/problems/minimum-number-of-vertices-to-reach-all-nodes/)
* **Priority:** **P1 – Must Do** *(Essential interview pattern)*
* **Topic & Difficulty:** Directed Acyclic Graph (DAG) Indegree Analysis — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft, Bloomberg

---

## 1. Topic Explanation: Zero-Indegree Vertices in a DAG
You are given a **Directed Acyclic Graph (DAG)** with `n` vertices (`0 .. n - 1`) and directed `edges` (`[from, to]`).

Think about any vertex `v`:
* **If `indegree[v] > 0`:** There is at least one directed edge `u -> v` coming into `v`. Any starting set that can reach `u` can also continue along `u -> v` to reach `v`—so `v` **never needs** to be in the starting set!
* **If `indegree[v] == 0`:** **No other vertex** in the entire graph has a directed edge pointing into `v`! Therefore, **no vertex can ever reach `v` unless `v` itself is included in the starting set**.

Because the graph is a **DAG** (no cycles), every vertex is reachable from at least one source vertex with `indegree == 0`. Thus, the **unique minimum starting set** is **exact the set of all vertices with `indegree == 0`**!

---

## 2. Problem Explanation
Given a **directed acyclic graph**, with `n` vertices numbered from `0` to `n - 1` and an array `edges` where `edges[i] = [fromi, toi]` represents a directed edge from node `fromi` to node `toi`.

Find the **smallest set of vertices** from which all nodes in the graph are reachable. It's guaranteed that a unique solution exists. Notice that you can return the vertices in **any order**.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
n = 6, edges = [[0,1],[0,2],[2,5],[3,4],[4,2]]
```
* Incoming edges (`indegree[to]++`):
  * `0`: `indegree = 0`
  * `1`: `indegree = 1` (from `0`)
  * `2`: `indegree = 2` (from `0` and `4`)
  * `3`: `indegree = 0`
  * `4`: `indegree = 1` (from `3`)
  * `5`: `indegree = 1` (from `2`)
* Vertices with `indegree == 0`: **`[0, 3]`**.
  * From `0`: reaches `0, 1, 2, 5`.
  * From `3`: reaches `3, 4, 2, 5`.
  * Together they reach all `6` nodes!

---

## 4. C++ Code Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> findSmallestSetOfVertices(int n, vector<vector<int>>& edges) {
        vector<int> indegree(n, 0);
        for (const auto& e : edges) {
            ++indegree[e[1]]; // e[1] has an incoming edge from e[0]
        }

        vector<int> sources;
        for (int i = 0; i < n; ++i) {
            if (indegree[i] == 0) {
                sources.push_back(i);
            }
        }

        return sources;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **`++indegree[e[1]];`:** For each directed edge `e[0] -> e[1]`, we only care that `e[1]` has an incoming edge—we don't even need to build a full adjacency list!
* **Collecting `indegree[i] == 0`:** Every vertex with zero incoming edges must be included, and every vertex with positive in-degree can be reached from one of those zero-indegree sources in a DAG.

---

## 6. Key Intuition & Complexity

### Key Intuition
* In a DAG, a vertex with `indegree == 0` cannot be reached from any other node (so it **must** be in the answer), and every other node has at least one predecessor.

### Complexity Analysis
* **Time Complexity:** $O(V + E)$ where $V = n$ and $E = \text{edges.size()}$.
* **Space Complexity:** $O(V)$ for the `indegree` array (excluding output).

---

## 7. Common Mistakes to Avoid
* **Checking `outdegree == 0` instead of `indegree == 0`:** Sink nodes (`outdegree == 0`) cannot reach earlier nodes in a directed graph.
* **Assuming this works if the graph has a pure cycle (`0 -> 1 -> 2 -> 0`):** In a pure cycle every vertex has `indegree == 1`, requiring `1` start node rather than `0`; this problem guarantees a **DAG**.

---

## 8. Follow-Up Questions
1. **Why is the solution guaranteed to be unique in a DAG?** Because any vertex with `indegree == 0` has no incoming path from any other vertex, making its inclusion mandatory, and in a DAG every remaining vertex has a directed path from at least one `indegree == 0` vertex.
