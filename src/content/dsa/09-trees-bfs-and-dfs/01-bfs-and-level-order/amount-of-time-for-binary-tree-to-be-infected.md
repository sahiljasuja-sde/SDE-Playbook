---
title: Amount of Time for Binary Tree to Be Infected
order: 58
subsection: BFS and Level Order
difficulty: Medium
leetcode: https://leetcode.com/problems/amount-of-time-for-binary-tree-to-be-infected/
tags: [dsa, cpp, trees, bfs, dfs, graph]
---

# LeetCode 2385 — Amount of Time for Binary Tree to Be Infected

**LeetCode:** [Amount of Time for Binary Tree to Be Infected](https://leetcode.com/problems/amount-of-time-for-binary-tree-to-be-infected/)

## Problem

You are given the `root` of a binary tree with **unique** values, and an integer `start`. At minute `0`, an infection starts from the node with value `start`. Each minute, a node becomes infected if it is currently uninfected and is adjacent to an infected node. Return the **number of minutes** needed for the entire tree to be infected.

**Example:**
```text
Input:  root = [1, 5, 3, null, 4, 10, 6, 9, 2], start = 3
Output: 4
Explanation: Minute 0: {3} -> Min 1: {1, 10, 6} -> Min 2: {5} -> Min 3: {4} -> Min 4: {9, 2}.
```

---

## Optimal Approach: Undirected Adjacency Graph Construction + Multi-Layer BFS

### 1. Core Intuition

Because all node values are unique, build an undirected adjacency graph `unordered_map<int, vector<int>> adj` in one DFS pass (connecting every `(node->val, child->val)` bidirectionally), then run level-order BFS starting from `start`:
- Initialize `int minutes = -1` (since minute `0` infects `start` itself).
- Increment `++minutes` once per BFS wave until the queue empties.

### 2. Optimal C++ Solution

```cpp
#include <queue>
#include <unordered_map>
#include <unordered_set>
#include <vector>
using namespace std;

class Solution {
    void buildGraph(TreeNode* node, unordered_map<int, vector<int>>& adj) {
        if (!node) return;
        if (node->left) {
            adj[node->val].push_back(node->left->val);
            adj[node->left->val].push_back(node->val);
            buildGraph(node->left, adj);
        }
        if (node->right) {
            adj[node->val].push_back(node->right->val);
            adj[node->right->val].push_back(node->val);
            buildGraph(node->right, adj);
        }
    }

public:
    int amountOfTime(TreeNode* root, int start) {
        unordered_map<int, vector<int>> adj;
        buildGraph(root, adj);

        queue<int> q;
        unordered_set<int> visited;
        q.push(start);
        visited.insert(start);

        int minutes = -1;
        while (!q.empty()) {
            int sz = static_cast<int>(q.size());
            ++minutes;

            for (int i = 0; i < sz; ++i) {
                int curr = q.front();
                q.pop();

                for (int neighbor : adj[curr]) {
                    if (visited.insert(neighbor).second) {
                        q.push(neighbor);
                    }
                }
            }
        }

        return minutes;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [1, 5, 3, null, 4, 10, 6, 9, 2]`, `start = 3`

- Wave 0 (`minutes = 0`): `{3}` $\rightarrow$ enqueues `1, 10, 6`.
- Wave 1 (`minutes = 1`): `{1, 10, 6}` $\rightarrow$ enqueues `5`.
- Wave 2 (`minutes = 2`): `{5}` $\rightarrow$ enqueues `4`.
- Wave 3 (`minutes = 3`): `{4}` $\rightarrow$ enqueues `9, 2`.
- Wave 4 (`minutes = 4`): `{9, 2}` $\rightarrow$ queue empties.

**Final Output:** `4`

### 4. Why This Works

The total infection time equals the **eccentricity** (maximum shortest-path distance) of `start` in the underlying undirected tree, which level-by-level BFS computes directly.

### 5. Important Edge Cases

- **Single-node tree (`[1]`, `start = 1`):** Wave 0 sets `minutes = 0` and terminates immediately, returning `0`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | $O(n)$ graph construction plus $O(n)$ BFS traversal. |
| **Space** | $O(n)$ | Adjacency list, `visited` set, and queue hold $O(n)$ entries. |

> **Interview Pattern:** Burning Tree = Eccentricity via Undirected BFS (`minutes = -1`, increment per level wave).
