---
title: "Largest Color Value in a Directed Graph – LeetCode 1857 (Hard)"
order: 2337
difficulty: Hard
subsection: "Topological Sorting"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, ByteDance]
leetcode: https://leetcode.com/problems/largest-color-value-in-a-directed-graph/
---
# Largest Color Value in a Directed Graph – LeetCode 1857 (Hard)

* **LeetCode Link:** [LeetCode 1857 – Largest Color Value in a Directed Graph](https://leetcode.com/problems/largest-color-value-in-a-directed-graph/)
* **Priority:** **P2 – Important** *(Common variation & deeper understanding)*
* **Topic & Difficulty:** Topological Sort + DP on DAG (`dp[node][color]`) — **Hard**
* **Companies:** Google, Amazon, Meta, Microsoft, ByteDance

---

## 1. Topic Explanation: Dynamic Programming Along a Topological Order
There is a directed graph with `n` nodes (`0 .. n - 1`) and `m` edges, where each node `u` has a lowercase English color `colors[u]` (`'a'..'z'`, 26 colors). For any valid directed path `v_1 -> v_2 -> ... -> v_k`, its **color value** for color `c` is the number of nodes on that path with color `c`.

If the graph contains a **directed cycle**, paths of arbitrary length exist and we return `-1`. Otherwise, the graph is a **DAG**, so we can compute `dp[v][c]` = maximum count of color `c` on any valid path **ending at node `v`** in **topological order** (Kahn's algorithm):
1. Initialize `dp[u][colors[u] - 'a'] = 1` for every node `u` (the trivial path `[u]` of length 1).
2. When popping `u` in Kahn's BFS (`u` precedes `v` for every directed edge `u -> v`):
   * Update `answer = max(answer, dp[u][c])` for all `c in 0..25`.
   * For each outgoing neighbor `v` of `u`, propagate counts forward to `v`:
     * For every color `c in 0..25`: `dp[v][c] = max(dp[v][c], dp[u][c] + (colors[v] - 'a' == c ? 1 : 0))`.
     * Decrement `indegree[v]`; if `0`, push `v`.
3. After BFS, if `visitedCount < n`, a cycle exists $\rightarrow$ return `-1`; otherwise return `answer`.

---

## 2. Problem Explanation
There is a directed graph of `n` colored nodes and `m` edges. The nodes are numbered from `0` to `n - 1`.

You are given a string `colors` where `colors[i]` is a lowercase English letter representing the color of the `i`-th node in **0-indexed** order. You are also given a 2D array `edges` where `edges[j] = [aj, bj]` indicates that there is a **directed edge** from node `aj` to node `bj`.

A valid path in the graph is a sequence of nodes `x_1 -> x_2 -> x_3 -> ... -> x_k` such that there is a directed edge from `x_i` to `x_{i+1}` for every `1 <= i < k`. The **color value** of the path is the number of nodes that are colored with the **most frequently occurring color** along that path.

Return the **largest color value** of any valid path in the given graph, or `-1` if the graph contains a cycle.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
colors = "abaca"
edges = [[0,1],[0,2],[2,3],[3,4]]
```
* Path `0 -> 2 -> 3 -> 4` has node colors `'a' -> 'a' -> 'c' -> 'a'`.
* Color `'a'` appears **`3`** times along this path $\rightarrow$ return **`3`**.

### Example 2 (Cycle)
```text
colors = "a"
edges = [[0,0]]
```
* Self-loop `0 -> 0` is a cycle $\rightarrow$ return **`-1`**.

---

## 4. C++ Code Solution

```cpp
#include <vector>
#include <string>
#include <queue>
#include <algorithm>
using namespace std;

class Solution {
public:
    int largestPathValue(string colors, vector<vector<int>>& edges) {
        int n = static_cast<int>(colors.size());
        vector<vector<int>> adj(n);
        vector<int> indegree(n, 0);

        for (const auto& e : edges) {
            int u = e[0];
            int v = e[1];
            adj[u].push_back(v);
            ++indegree[v];
        }

        // dp[u][c] = max occurrences of color c (0..25) on any path ending at u
        vector<vector<int>> dp(n, vector<int>(26, 0));
        queue<int> q;

        for (int i = 0; i < n; ++i) {
            int c = colors[i] - 'a';
            dp[i][c] = 1;
            if (indegree[i] == 0) {
                q.push(i);
            }
        }

        int visitedNodes = 0;
        int answer = 0;

        while (!q.empty()) {
            int u = q.front();
            q.pop();
            ++visitedNodes;

            for (int c = 0; c < 26; ++c) {
                answer = max(answer, dp[u][c]);
            }

            for (int v : adj[u]) {
                int vColor = colors[v] - 'a';
                for (int c = 0; c < 26; ++c) {
                    int candidate = dp[u][c] + (c == vColor ? 1 : 0);
                    if (candidate > dp[v][c]) {
                        dp[v][c] = candidate;
                    }
                }
                if (--indegree[v] == 0) {
                    q.push(v);
                }
            }
        }

        return (visitedNodes == n) ? answer : -1;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **`dp[i][colors[i] - 'a'] = 1;`:** Even before incoming edges are processed, node `i` alone forms a path of length 1 containing its own color once.
* **Transition from `u` to `v`:** Because `u` is processed in topological order *after* all predecessors of `u` have already updated `dp[u]`, `dp[u][c]` holds the exact best count of color `c` reaching `u`. Extending the path from `u` to `v` adds `+1` to color `vColor` and `0` to all other colors `c != vColor`.
* **`visitedNodes == n`:** Detects any directed cycle cleanly just like Kahn's algorithm.

---

## 6. Key Intuition & Complexity

### Key Intuition
* Combining **topological sort (Kahn's BFS)** with **path-count DP (`dp[node][26]`)** computes longest same-color path frequencies in one pass over the DAG and simultaneously rejects cyclic graphs.

### Complexity Analysis
* **Time Complexity:** $O(26 \cdot (V + E)) = O(V + E)$ — each of the $V$ nodes and $E$ edges is processed once with an inner loop of constant size `26`.
* **Space Complexity:** $O(26 \cdot V + E) = O(V + E)$ for `adj`, `indegree`, `dp`, and `q`.

---

## 7. Common Mistakes to Avoid
* **Transitioning before `u` is popped:** If you update `dp[v]` before all predecessors of `u` have finished updating `dp[u]`, `dp[u][c]` might be incomplete. Updating `dp[v]` when `u` is popped guarantees `dp[u]` is final.
* **Forgetting `visitedNodes == n` cycle check:** Could return a finite count instead of `-1` on a cyclic graph.

---

## 8. Follow-Up Questions
1. **Why is the alphabet size capped at 26 crucial here?** Because `26 * (V + E)` stays linear in `V + E` (`~2.6e6` operations for $N = 10^5$), whereas an arbitrary $O(V)$ number of colors would make `dp[V][C]` $O(V \cdot C)$ or $O(V^2)$.
