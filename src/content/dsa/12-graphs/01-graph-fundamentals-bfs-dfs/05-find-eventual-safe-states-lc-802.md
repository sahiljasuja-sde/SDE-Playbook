---
title: "Find Eventual Safe States – LeetCode 802 (Medium)"
order: 1905
difficulty: Medium
subsection: "Graph Fundamentals: BFS and DFS"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Uber]
leetcode: https://leetcode.com/problems/find-eventual-safe-states/
---
# Find Eventual Safe States – LeetCode 802 (Medium)

* **LeetCode Link:** [LeetCode 802 – Find Eventual Safe States](https://leetcode.com/problems/find-eventual-safe-states/)
* **Priority:** **P1 – Must Do** *(Essential interview pattern)*
* **Topic & Difficulty:** Graph Fundamentals / Cycle Detection (3-Color DFS & Reverse Topological Sort) — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft, Uber

---

## 1. Topic Explanation: Safe Nodes vs. Cycle Nodes in a Directed Graph
In a directed graph, a node is a **terminal node** if it has **no outgoing edges** (`graph[u].empty()`). A node is an **eventual safe node** if **every possible path** starting from that node eventually terminates at a terminal node—meaning **no path starting from it can enter or reach a cycle** (nor hit a node stuck in a cycle).

Two clean approaches solve this:
1. **3-Color DFS (`0 = unvisited`, `1 = visiting / on current recursion stack`, `2 = safe / verified`):** Any edge into a `1` (`visiting`) node reveals a cycle; if all outgoing neighbors of `u` are safe, `u` becomes `2` (`safe`).
2. **Reverse Graph + Kahn's Topological Sort:** Reverse every directed edge `u -> v` into `v -> u`. Terminal nodes originally had `outdegree == 0`, which becomes `indegree == 0` in the reversed graph! Popping zero-indegree nodes in the reversed graph propagates safety backwards to every node whose outgoing paths all lead to safe nodes.

---

## 2. Problem Explanation
There is a directed graph of `n` nodes with labels from `0` to `n - 1`, represented by `graph` where `graph[i]` is a list of nodes `j` such that `(i, j)` is a directed edge.

Return an array containing all the **safe nodes** of the graph, **sorted in ascending order**.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
graph = [[1,2],[2,3],[5],[0],[5],[],[]]
```
* Node `5` (`[]`) and Node `6` (`[]`) are terminal nodes $\rightarrow$ **safe**.
* Node `4` only goes to `5` (safe) $\rightarrow$ **safe**.
* Node `0 -> 1 -> 2 -> 0` forms a cycle; `1 -> 2 -> 3` hits `0` (cycle) $\rightarrow$ `0, 1, 2, 3` are **unsafe**.
* Safe nodes in ascending order: `[2, 4, 5, 6]`? Wait—let's check `2`: `graph[2] = [5]`, so `2` IS safe! Let's trace carefully:
  * `graph[0] = [1, 2]`
  * `graph[1] = [2, 3]`
  * `graph[2] = [5]` $\rightarrow$ `2` is safe!
  * `graph[3] = [0]` $\rightarrow$ `3 -> 0 -> 1 -> 3` cycle $\rightarrow$ `3, 1, 0` unsafe.
  * `graph[4] = [5]` $\rightarrow$ `4` is safe!
  * `graph[5] = []` $\rightarrow$ `5` is safe!
  * `graph[6] = []` $\rightarrow$ `6` is safe!
* Safe nodes: **`[2, 4, 5, 6]`**.

#### Reverse Topological Sort Walkthrough on Example 1
Original edges `u -> v` reversed to `v -> u`, with `outdeg[u] = graph[u].size()`:
* Initially `outdeg`: `0:2, 1:2, 2:1, 3:1, 4:1, 5:0, 6:0`.
* Queue starts with `outdeg == 0`: `[5, 6]`.
* Pop `5`: `5` is safe; reverse edges from `5` come from `2` and `4` $\rightarrow$ decrement `outdeg[2]` to `0` (push `2`), decrement `outdeg[4]` to `0` (push `4`).
* Pop `6`: no incoming reverse edges.
* Pop `2`: `2` is safe; reverse edge from `2` comes from `1` $\rightarrow$ decrement `outdeg[1]` from `2` to `1` (still `> 0` because `1` also points to `3`).
* Pop `4`: `4` is safe.
* Nodes marked safe: `{5, 6, 2, 4}` $\rightarrow$ sorted: `[2, 4, 5, 6]`.

---

## 4. C++ Code Solutions

### Approach 1: 3-Color DFS (`0 = Unvisited, 1 = Visiting, 2 = Safe`)
```cpp
#include <vector>
using namespace std;

class Solution {
public:
    // state: 0 = unvisited, 1 = visiting (in stack), 2 = safe
    bool isSafe(int u, const vector<vector<int>>& graph, vector<int>& state) {
        if (state[u] != 0) {
            return state[u] == 2;
        }

        state[u] = 1; // Mark as currently visiting
        for (int v : graph[u]) {
            if (!isSafe(v, graph, state)) {
                return false; // v is in/leads to a cycle; u stays 1 (unsafe)
            }
        }

        state[u] = 2; // All outgoing paths are safe
        return true;
    }

    vector<int> eventualSafeNodes(vector<vector<int>>& graph) {
        int n = static_cast<int>(graph.size());
        vector<int> state(n, 0);
        vector<int> safeNodes;

        for (int i = 0; i < n; ++i) {
            if (isSafe(i, graph, state)) {
                safeNodes.push_back(i);
            }
        }
        return safeNodes;
    }
};
```

### Approach 2: Reverse Graph + Kahn's Algorithm
```cpp
#include <vector>
#include <queue>
using namespace std;

class SolutionReverseTopo {
public:
    vector<int> eventualSafeNodes(vector<vector<int>>& graph) {
        int n = static_cast<int>(graph.size());
        vector<vector<int>> revAdj(n);
        vector<int> outdegree(n, 0);
        queue<int> q;

        for (int u = 0; u < n; ++u) {
            outdegree[u] = static_cast<int>(graph[u].size());
            if (outdegree[u] == 0) {
                q.push(u);
            }
            for (int v : graph[u]) {
                revAdj[v].push_back(u);
            }
        }

        vector<bool> safe(n, false);
        while (!q.empty()) {
            int u = q.front();
            q.pop();
            safe[u] = true;

            for (int prev : revAdj[u]) {
                if (--outdegree[prev] == 0) {
                    q.push(prev);
                }
            }
        }

        vector<int> ans;
        for (int i = 0; i < n; ++i) {
            if (safe[i]) ans.push_back(i);
        }
        return ans;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **Three states in DFS:** Using just `visited` (`true/false`) isn't enough in a directed graph because visiting a node from a *different* branch is fine, whereas hitting a node with `state == 1` (on the active recursion path) means we found a **cycle**.
* **Reversing edges in Approach 2:** A node `prev` has an edge `prev -> u`. Once `u` is confirmed safe, `prev` loses one dependency on an unverified outgoing edge (`--outdegree[prev]`). When `outdegree[prev]` reaches `0`, **every** outgoing edge from `prev` leads to a safe node, so `prev` itself becomes safe.

---

## 6. Key Intuition & Complexity

### Key Intuition
* A node is unsafe **if and only if** it can reach a cycle (including a self-loop `u -> u`).
* In reverse topological order, safety flows **backward** from sinks (`outdegree == 0`) to predecessors whose outgoing edges all terminate in safe sinks.

### Complexity Analysis
* **Time Complexity:** $O(V + E)$ for both 3-color DFS and reverse Kahn's algorithm.
* **Space Complexity:** $O(V + E)$ for the reversed adjacency list, queue, and state arrays.

---

## 7. Common Mistakes to Avoid
* **Using only a 2-state `visited` array in DFS:** Confuses a previously finished safe/unsafe node with an active cycle ancestor.
* **Sorting manually when iterating `0 .. n - 1`:** Iterating `i` from `0` to `n - 1` naturally produces `safeNodes` in ascending order.
* **Decrementing `outdegree[u]` instead of `outdegree[prev]` in reverse BFS:** `outdegree[prev]` tracks how many outgoing edges `prev` still has left to validate.

---

## 8. Follow-Up Questions
1. **What if we want to find all nodes that belong to at least one cycle (rather than only nodes that can reach a cycle)?** After topological removal / SCC decomposition, nodes in non-trivial SCCs or nodes with remaining in-degree/out-degree in cyclic components form cyclic sets.
2. **How do you detect a self-loop (`u -> u`) in `graph`?** In 3-color DFS, `v == u` has `state[v] == 1`, so `isSafe(v)` returns `false` automatically.
3. **Can this be solved iteratively without recursion?** Yes—both Kahn's algorithm on the reversed graph and an explicit DFS stack with post-order state transitions avoid recursion.
