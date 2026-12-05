---
title: "All Paths From Source to Target – LeetCode 797 (Medium)"
order: 1904
difficulty: Medium
subsection: "Graph Fundamentals: BFS and DFS"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Apple]
leetcode: https://leetcode.com/problems/all-paths-from-source-to-target/
---
# All Paths From Source to Target – LeetCode 797 (Medium)

* **LeetCode Link:** [LeetCode 797 – All Paths From Source to Target](https://leetcode.com/problems/all-paths-from-source-to-target/)
* **Priority:** **P2 – Important** *(Common variation & deeper understanding)*
* **Topic & Difficulty:** Graph Fundamentals (Backtracking / DFS on DAG) — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft, Apple

---

## 1. Topic Explanation: Backtracking on a Directed Acyclic Graph (DAG)
The input `graph` is a **Directed Acyclic Graph (DAG)** of `n` nodes (`0` to `n - 1`), where `graph[i]` lists all nodes `j` reachable by a directed edge `i -> j`.

Because the graph is a **DAG**, there are **no cycles**—so a simple path can never revisit a node already in the current `path`. However, **multiple paths can share nodes**, which means we must **backtrack** (`path.pop_back()`) after exploring a branch so other paths can use that node.

---

## 2. Problem Explanation
Given a DAG of `n` nodes labeled from `0` to `n - 1`, find **all possible paths** from node `0` (`source`) to node `n - 1` (`target`), and return them in any order.

Each path is represented as a list of node IDs starting with `0` and ending with `n - 1`.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
graph = [[1,2],[3],[3],[]]
```
Here `n = 4`, so `source = 0` and `target = 3`:
* Edges: `0 -> 1`, `0 -> 2`, `1 -> 3`, `2 -> 3`.
* Paths from `0` to `3`:
  1. `[0, 1, 3]`
  2. `[0, 2, 3]`

#### Step-by-Step Backtracking Dry Run
1. `path = [0]`. Neighbors of `0` are `1, 2`.
2. Push `1` $\rightarrow$ `path = [0, 1]`. Neighbor of `1` is `3`.
3. Push `3` $\rightarrow$ `path = [0, 1, 3]`. `node == 3`! Record `[0, 1, 3]`, pop `3` $\rightarrow$ `path = [0, 1]`.
4. No more neighbors of `1` $\rightarrow$ pop `1` $\rightarrow$ `path = [0]`.
5. Push `2` $\rightarrow$ `path = [0, 2]`. Neighbor of `2` is `3`.
6. Push `3` $\rightarrow$ `path = [0, 2, 3]`. `node == 3`! Record `[0, 2, 3]`, pop `3`, pop `2`, pop `0`.

---

## 4. C++ Code Solutions

### Approach: DFS Backtracking
```cpp
#include <vector>
using namespace std;

class Solution {
public:
    void dfs(int node, int target, const vector<vector<int>>& graph,
             vector<int>& currentPath, vector<vector<int>>& allPaths) {
        if (node == target) {
            allPaths.push_back(currentPath);
            return;
        }

        for (int nextNode : graph[node]) {
            currentPath.push_back(nextNode);
            dfs(nextNode, target, graph, currentPath, allPaths);
            currentPath.pop_back();
        }
    }

    vector<vector<int>> allPathsSourceTarget(vector<vector<int>>& graph) {
        int n = static_cast<int>(graph.size());
        vector<vector<int>> allPaths;
        vector<int> currentPath = {0};

        dfs(0, n - 1, graph, currentPath, allPaths);
        return allPaths;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **`vector<int> currentPath = {0};`:** Initializes the path with the starting node `0`.
* **Base case `if (node == target)`:** When we reach `n - 1`, `currentPath` holds a complete valid path, which we copy into `allPaths`.
* **Choose–Explore–Unchoose (`push_back` / `pop_back`):** Adding `nextNode` before `dfs(...)` and removing it (`pop_back()`) immediately after ensures `currentPath` accurately reflects the active recursion branch.

---

## 6. Key Intuition & Complexity

### Key Intuition
* Because the graph is guaranteed to be a DAG, we don't need a global `visited` array that permanently blocks nodes—doing so would prevent later paths from passing through shared intermediate vertices like node `3`.

### Complexity Analysis
* **Time Complexity:** $O(2^n \cdot n)$ in the worst case (for example, in a layered/tournament-like DAG there can be up to $2^{n-2}$ paths from `0` to `n - 1`, and copying each path of length up to $n$ takes $O(n)$).
* **Space Complexity:** $O(n)$ for recursion depth and `currentPath` (excluding the output `allPaths` storage).

---

## 7. Common Mistakes to Avoid
* **Forgetting `currentPath.pop_back()` after `dfs(...)`:** Corrupts subsequent sibling branches.
* **Permanently marking nodes `visited` across branches:** Blocks valid alternate paths through shared nodes.
* **Hardcoding `3` instead of `n - 1`:** The target node is always the last index `graph.size() - 1`.

---

## 8. Follow-Up Questions
1. **What if the graph is *not* guaranteed to be a DAG (could contain cycles)?** Maintain an `onPath` (`visiting`) boolean array: mark `onPath[node] = true` on entry and `onPath[node] = false` on exit (`pop_back`) so we never loop infinitely on a cycle while still allowing distinct simple paths.
2. **How do you count the *number* of paths from `0` to `n - 1` in a DAG without enumerating all paths?** Use topological DP (`dp[u] = sum(dp[v])` for `v` in `graph[u]`, with `dp[n - 1] = 1`), running in $O(V + E)$.
3. **What if edges have weights and you want the shortest or longest path?** Shortest path on a DAG can be computed in $O(V + E)$ via topological order relaxation.
