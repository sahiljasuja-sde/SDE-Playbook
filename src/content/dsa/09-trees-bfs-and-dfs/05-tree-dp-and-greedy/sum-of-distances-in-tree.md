---
title: Sum of Distances in Tree
order: 55
subsection: Tree DP and Greedy Problems
difficulty: Hard
leetcode: https://leetcode.com/problems/sum-of-distances-in-tree/
tags: [dsa, cpp, trees, tree-dp, rerooting, dfs]
---

# LeetCode 834 — Sum of Distances in Tree

**LeetCode:** [Sum of Distances in Tree](https://leetcode.com/problems/sum-of-distances-in-tree/)

## Problem

There is an undirected connected tree with `n` nodes labeled from `0` to `n - 1` and `n - 1` edges. Return an array `answer` of length `n` where `answer[i]` is the **sum of the distances** between the `i`-th node in the tree and all other nodes.

**Example:**
```text
Input:  n = 6, edges = {{0, 1}, {0, 2}, {2, 3}, {2, 4}, {2, 5}}
Output: {8, 12, 6, 10, 10, 10}
Explanation: Node 2 is central with total distance 1 + 1 + 1 + 1 + 2 = 6 to the other 5 nodes.
```

---

## Optimal Approach: Two-Pass Rerooting Tree DP (`ans[v] = ans[u] - count[v] + (n - count[v])`)

### 1. Core Intuition

Running BFS/DFS from every node takes $O(n^2)$. Instead, compute the answer for root `0` first and **shift the root across each edge `(u, v)` in $O(1)$**:
1. **Pass 1 (Bottom-Up Post-Order from `0`):** Compute:
   - `count[u]`: number of nodes in the subtree rooted at `u` (including `u`).
   - `ans[u]`: sum of distances from `u` to all nodes **inside `u`'s subtree** (`ans[u] += ans[v] + count[v]` for each child `v`, since every node in `v`'s subtree is 1 edge farther from `u` than from `v`). After Pass 1, `ans[0]` is completely exact!
2. **Pass 2 (Top-Down Rerooting Pre-Order from `0`):** When moving the root from parent `u` to adjacent child `v`:
   - All `count[v]` nodes inside `v`'s subtree move **1 step closer** (`- count[v]`).
   - All `n - count[v]` nodes outside `v`'s subtree move **1 step farther** (`+ (n - count[v])`).
   $$\text{ans}[v] = \text{ans}[u] - \text{count}[v] + (n - \text{count}[v])$$

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
    int n;
    vector<vector<int>> adj;
    vector<int> count;
    vector<int> ans;

    void postOrder(int u, int parent) {
        for (int v : adj[u]) {
            if (v == parent) continue;
            postOrder(v, u);
            count[u] += count[v];
            ans[u] += ans[v] + count[v];
        }
    }

    void preOrderReroot(int u, int parent) {
        for (int v : adj[u]) {
            if (v == parent) continue;
            ans[v] = ans[u] - count[v] + (n - count[v]);
            preOrderReroot(v, u);
        }
    }

public:
    vector<int> sumOfDistancesInTree(int numNodes, vector<vector<int>>& edges) {
        n = numNodes;
        adj.assign(n, {});
        count.assign(n, 1);
        ans.assign(n, 0);

        for (const auto& edge : edges) {
            adj[edge[0]].push_back(edge[1]);
            adj[edge[1]].push_back(edge[0]);
        }

        postOrder(0, -1);
        preOrderReroot(0, -1);
        return ans;
    }
};
```

### 3. Detailed Dry Run

**Input:** `n = 6, edges = {{0, 1}, {0, 2}, {2, 3}, {2, 4}, {2, 5}}`

1. **Pass 1 (`postOrder(0, -1)`):**
   - `count = {6, 1, 4, 1, 1, 1}`.
   - `ans[2] = (0 + 1) + (0 + 1) + (0 + 1) = 3`.
   - `ans[0] = (0 + 1) + (3 + 4) = 8`.
2. **Pass 2 (`preOrderReroot(0, -1)`):**
   - `ans[1] = 8 - 1 + (6 - 1) = 12`.
   - `ans[2] = 8 - 4 + (6 - 4) = 6`.
   - `ans[3] = ans[4] = ans[5] = 6 - 1 + (6 - 1) = 10`.

**Final Output:** `{8, 12, 6, 10, 10, 10}`

### 4. Why This Works

Every edge `(u, v)` partitions the tree into two components of sizes `count[v]` and `n - count[v]`, allowing global distance sums to transfer across edges in $O(1)$ time.

### 5. Important Edge Cases

- **Single node (`n = 1, edges = {}`):** Returns `{0}` cleanly.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Two linear DFS traversals over $n$ nodes and $n - 1$ edges. |
| **Space** | $O(n)$ | Adjacency list, `count`, `ans`, and recursion stack of size $O(n)$. |

> **Interview Pattern:** Rerooting Tree DP (`ans[v] = ans[u] - sub[v] + (n - sub[v])`). Whenever a problem asks for an all-roots metric on a tree, solve for root `0` bottom-up and propagate top-down across edges.
