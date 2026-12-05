---
title: Sum of Distances in Tree
order: 1097
difficulty: Hard
leetcode: https://leetcode.com/problems/sum-of-distances-in-tree/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, tree-dp, rerooting, dfs]
subsection: "Dynamic Programming - Trees and DAG DP"
---

# LeetCode 834 — Sum of Distances in Tree

**LeetCode:** [Sum of Distances in Tree](https://leetcode.com/problems/sum-of-distances-in-tree/)

## Problem

There is an undirected connected tree with `n` nodes labeled from `0` to `n - 1` and `n - 1` edges. You are given the integer `n` and the array `edges` where `edges[i] = [a_i, b_i]` indicates that there is an edge between nodes `a_i` and `b_i` in the tree. Return *an array `answer` of length `n` where `answer[i]` is the sum of the distances between the $i$-th node in the tree and all other nodes*.

**Example:**
```text
Input:  n = 6, edges = {{0, 1}, {0, 2}, {2, 3}, {2, 4}, {2, 5}}
Output: {8, 12, 6, 10, 10, 10}
Explanation: For root 0, sum of distances = 1 + 1 + 2 + 2 + 2 = 8.
```

---

## Optimal Approach: Two-Pass Rerooting Tree DP ($O(N)$)

### 1. Core Intuition

Running BFS/DFS from each of the `n` nodes costs $O(N^2)$. Instead, compute the answer for root `0` first and **reroot across every edge `(u -> v)` in $O(1)$ per step**:
1. **Pass 1 — Bottom-Up Subtree Sizes & Root-0 Sum (`dfs1`):** Root the tree at `0`. For every node `u`, compute `subtreeSize[u]` (number of nodes in `u`'s subtree, initialized to `1`) and accumulate `ans[0]` as the sum of depths of all nodes from `0`:
   $$\text{subtreeSize}[u] = 1 + \sum_{v \in \text{children}(u)} \text{subtreeSize}[v], \qquad \text{ans}[0] = \sum_{u = 0}^{n - 1} \text{depth}(u)$$
2. **Pass 2 — Top-Down Rerooting Shift (`dfs2`):** When shifting the root from parent `u` to adjacent child `v`:
   - All **`subtreeSize[v]`** nodes inside `v`'s subtree move **1 step closer** (`-subtreeSize[v]`).
   - All **`n - subtreeSize[v]`** remaining nodes outside `v`'s subtree move **1 step farther** (`+(n - subtreeSize[v])`):
   $$\text{ans}[v] = \text{ans}[u] - \text{subtreeSize}[v] + (n - \text{subtreeSize}[v])$$

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> sumOfDistancesInTree(int n, vector<vector<int>>& edges) {
        vector<vector<int>> adj(n);
        for (const auto& e : edges) {
            adj[e[0]].push_back(e[1]);
            adj[e[1]].push_back(e[0]);
        }

        vector<int> subtreeSize(n, 1);
        vector<int> ans(n, 0);

        // Pass 1: Compute subtree sizes and ans[0] (sum of depths from node 0)
        auto dfs1 = [&](auto& self, int u, int parent, int depth) -> void {
            ans[0] += depth;
            for (int v : adj[u]) {
                if (v == parent) {
                    continue;
                }
                self(self, v, u, depth + 1);
                subtreeSize[u] += subtreeSize[v];
            }
        };

        // Pass 2: Reroot from u -> v in O(1) per edge
        auto dfs2 = [&](auto& self, int u, int parent) -> void {
            for (int v : adj[u]) {
                if (v == parent) {
                    continue;
                }
                ans[v] = ans[u] - subtreeSize[v] + (n - subtreeSize[v]);
                self(self, v, u);
            }
        };

        dfs1(dfs1, 0, -1, 0);
        dfs2(dfs2, 0, -1);
        return ans;
    }
};
```

### 3. Detailed Dry Run

**Input:** `n = 6, edges = {{0, 1}, {0, 2}, {2, 3}, {2, 4}, {2, 5}}`

- **Pass 1 (`dfs1`):**
  - `subtreeSize = {6, 1, 4, 1, 1, 1}`.
  - `ans[0] = 0 + 1 + 1 + 2 + 2 + 2 = 8`.
- **Pass 2 (`dfs2`):**
  - `0 -> 1`: `ans[1] = 8 - 1 + (6 - 1) = 12`.
  - `0 -> 2`: `ans[2] = 8 - 4 + (6 - 4) = 6`.
  - `2 -> 3`: `ans[3] = 6 - 1 + (6 - 1) = 10` (and identically `ans[4] = 10, ans[5] = 10`).

**Final Output:** `{8, 12, 6, 10, 10, 10}`

### 4. Why This Works

Moving across edge `(u, v)` partitions the tree into two connected components of sizes `subtreeSize[v]` and `n - subtreeSize[v]`, changing every distance by exactly `-1` or `+1`.

### 5. Important Edge Cases & Follow-Ups

- **Single node (`n = 1, edges = {}`):** `dfs1` adds `depth = 0`, `dfs2` has no edges, returning `{0}`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(N)$ | Two linear tree traversals visiting each of the $N - 1$ edges twice. |
| **Space** | $O(N)$ | Adjacency list, `subtreeSize`, `ans`, and recursion stack of size $O(N)$. |

> **Interview Pattern:** Rerooting Tree DP (Pass 1: bottom-up subtree aggregation at root `0`; Pass 2: top-down $O(1)$ root transition `ans[v] = ans[u] - sz[v] + (n - sz[v])`).
