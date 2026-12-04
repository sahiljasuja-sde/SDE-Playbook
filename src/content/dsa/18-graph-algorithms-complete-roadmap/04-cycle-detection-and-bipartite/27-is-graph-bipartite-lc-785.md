---
title: "Is Graph Bipartite? – LeetCode 785 (Medium)"
order: 2227
difficulty: Medium
subsection: "Cycle Detection and Bipartite Graphs"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Apple, Bloomberg, Uber]
leetcode: https://leetcode.com/problems/is-graph-bipartite/
---
# Is Graph Bipartite? – LeetCode 785 (Medium)

* **LeetCode Link:** [LeetCode 785 – Is Graph Bipartite?](https://leetcode.com/problems/is-graph-bipartite/)
* **Priority:** **P1 – Must Do** *(Essential interview pattern)*
* **Topic & Difficulty:** Cycle Detection & Bipartite Graphs (2-Coloring via BFS / DFS) — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft, Apple, Bloomberg, Uber

---

## 1. Topic Explanation: 2-Coloring & Bipartite Graphs
A graph is **bipartite** if its vertices can be split into **two disjoint sets (`Set A` and `Set B`)** such that **every edge connects a vertex in `Set A` to a vertex in `Set B`**—meaning **no edge connects two vertices within the same set**.

* **Graph-Theoretic Characterization:** A graph is bipartite **if and only if it contains no odd-length cycle**.
* **2-Coloring Algorithm:** Assign color `0` or `1` to each uncolored component:
  * Color a starting node `0`.
  * Every uncolored neighbor `v` of `u` gets the opposite color `1 - color[u]`.
  * If an already-colored neighbor `v` has `color[v] == color[u]`, there is an **edge between two same-colored nodes** (an odd cycle), so the graph is **not bipartite** (`return false`).
* **Disconnected Components:** Always loop `i` from `0` to `n - 1` and run BFS/DFS whenever `color[i] == -1`, because a graph can have multiple disconnected components.

---

## 2. Problem Explanation
There is an **undirected graph** with `n` nodes, where each node is numbered between `0` and `n - 1`. You are given a 2D array `graph`, where `graph[u]` is an array of nodes that node `u` is adjacent to.

* There are no self-edges (`u` is not in `graph[u]`) and no parallel edges.
* Return `true` if and only if the graph is **bipartite**.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1 (Bipartite)
```text
graph = [[1,2,3],[0,2],[0,1,3],[0,2]]
```
* Partition into two sets: `{0, 2}` (color `0`) and `{1, 3}` (color `1`).
* Edges: `(0,1), (0,2)?` Wait—`0` is adjacent to `2`, so let's trace carefully!
  * Color `0` as `0`. Neighbors of `0` are `1, 2, 3` $\rightarrow$ color `1, 2, 3` as `1`.
  * Now check neighbors of `1` (`color = 1`): neighbor `0` has `color = 0` (ok), neighbor `2` has `color = 1` (**conflict!** Both `1` and `2` are in `graph[0]` and connected to each other, forming triangle `0-1-2`, an odd cycle of length 3!).
  * Return **`false`**.

### Example 2 (Bipartite 4-Cycle)
```text
graph = [[1,3],[0,2],[1,3],[0,2]]
```
* Color `0` $\rightarrow$ `0`. Neighbors `1, 3` $\rightarrow$ `1`.
* Neighbor `2` of `1` $\rightarrow$ `0`. Neighbor `2` of `3` $\rightarrow$ `0`.
* Every edge connects color `0` to color `1` $\rightarrow$ return **`true`**.

---

## 4. C++ Code Solutions

### Approach 1: BFS 2-Coloring
```cpp
#include <vector>
#include <queue>
using namespace std;

class Solution {
public:
    bool isBipartite(vector<vector<int>>& graph) {
        int n = static_cast<int>(graph.size());
        vector<int> color(n, -1); // -1 = uncolored, 0 or 1 = two colors

        for (int start = 0; start < n; ++start) {
            if (color[start] != -1) continue;

            queue<int> q;
            color[start] = 0;
            q.push(start);

            while (!q.empty()) {
                int u = q.front();
                q.pop();

                for (int v : graph[u]) {
                    if (color[v] == -1) {
                        color[v] = 1 - color[u];
                        q.push(v);
                    } else if (color[v] == color[u]) {
                        return false;
                    }
                }
            }
        }

        return true;
    }
};
```

### Approach 2: DFS 2-Coloring
```cpp
#include <vector>
using namespace std;

class SolutionDFS {
public:
    bool dfsColor(int u, int c, const vector<vector<int>>& graph, vector<int>& color) {
        color[u] = c;
        for (int v : graph[u]) {
            if (color[v] == -1) {
                if (!dfsColor(v, 1 - c, graph, color)) {
                    return false;
                }
            } else if (color[v] == color[u]) {
                return false;
            }
        }
        return true;
    }

    bool isBipartite(vector<vector<int>>& graph) {
        int n = static_cast<int>(graph.size());
        vector<int> color(n, -1);

        for (int i = 0; i < n; ++i) {
            if (color[i] == -1) {
                if (!dfsColor(i, 0, graph, color)) {
                    return false;
                }
            }
        }
        return true;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **`color(n, -1)`:** Acts as both a `visited` array (`color[x] != -1`) and a partition label (`0` vs `1`).
* **Outer loop `for (int start = 0; start < n; ++start)`:** Ensures every disconnected component gets colored; even if component 1 is bipartite, component 2 might have an odd cycle.
* **`1 - color[u]`:** Flips `0 -> 1` and `1 -> 0` cleanly.
* **`else if (color[v] == color[u]) return false;`:** Detects an adjacent node already assigned the same color.

---

## 6. Key Intuition & Complexity

### Key Intuition
* A graph is 2-colorable (bipartite) **if and only if** greedy alternating coloring never encounters two adjacent nodes with the same color.

### Complexity Analysis
* **Time Complexity:** $O(V + E)$ — each vertex is colored once and each undirected edge is inspected at most twice.
* **Space Complexity:** $O(V)$ for `color` plus the queue or recursion stack.

---

## 7. Common Mistakes to Avoid
* **Only starting from node `0`:** Misses odd cycles in disconnected components.
* **Treating any cycle as non-bipartite:** Even-length cycles (like a square `0-1-2-3-0`) **are** bipartite! Only **odd**-length cycles break bipartiteness.

---

## 8. Follow-Up Questions
1. **How can you check bipartiteness using Disjoint Set Union (DSU)?** For each node `u`, unite all its neighbors `v` together (they must belong to the same set), and check that `u` is never in the same set as any of its neighbors `v`.
