---
title: All Nodes Distance K in Binary Tree
order: 57
subsection: BFS and Level Order
difficulty: Medium
leetcode: https://leetcode.com/problems/all-nodes-distance-k-in-binary-tree/
tags: [dsa, cpp, trees, bfs, dfs, graph]
---

# LeetCode 863 — All Nodes Distance K in Binary Tree

**LeetCode:** [All Nodes Distance K in Binary Tree](https://leetcode.com/problems/all-nodes-distance-k-in-binary-tree/)

## Problem

Given the `root` of a binary tree, the value of a `target` node, and an integer `k`, return an array of the values of all nodes that have a **distance `k`** from the `target` node (in any order).

**Example:**
```text
Input:  root = [3, 5, 1, 6, 2, 0, 8, null, null, 7, 4], target = 5, k = 2
Output: {7, 4, 1}
Explanation: Nodes at distance 2 from 5 are 7, 4 (downward) and 1 (upward through 3).
```

---

## Optimal Approach: Parent-Pointer Map + Radial Level-Order BFS from `target`

### 1. Core Intuition

A binary tree only stores downward pointers (`left`, `right`), whereas distance `k` can travel **upward through ancestors** as well:
1. **Annotate parent links:** Run a single DFS/BFS from `root` to populate `unordered_map<TreeNode*, TreeNode*> parent`.
2. **Radial BFS from `target`:** Push `target` into `queue<TreeNode*> q` and `unordered_set<TreeNode*> visited`.
3. Expand layer by layer for `dist = 0 .. k - 1`, advancing along all 3 undirected neighbors `{curr->left, curr->right, parent[curr]}`.
4. When `dist == k`, every node remaining in `q` is at exact distance `k`—collect their values!

### 2. Optimal C++ Solution

```cpp
#include <queue>
#include <unordered_map>
#include <unordered_set>
#include <vector>
using namespace std;

class Solution {
    void mapParents(TreeNode* node, TreeNode* par,
                    unordered_map<TreeNode*, TreeNode*>& parent) {
        if (!node) return;
        parent[node] = par;
        mapParents(node->left, node, parent);
        mapParents(node->right, node, parent);
    }

public:
    vector<int> distanceK(TreeNode* root, TreeNode* target, int k) {
        unordered_map<TreeNode*, TreeNode*> parent;
        mapParents(root, nullptr, parent);

        unordered_set<TreeNode*> visited;
        queue<TreeNode*> q;
        q.push(target);
        visited.insert(target);

        int dist = 0;
        while (!q.empty() && dist < k) {
            int sz = static_cast<int>(q.size());
            for (int i = 0; i < sz; ++i) {
                TreeNode* curr = q.front();
                q.pop();

                for (TreeNode* next : {curr->left, curr->right, parent[curr]}) {
                    if (next && visited.insert(next).second) {
                        q.push(next);
                    }
                }
            }
            ++dist;
        }

        vector<int> res;
        res.reserve(q.size());
        while (!q.empty()) {
            res.push_back(q.front()->val);
            q.pop();
        }
        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [3, 5, 1, 6, 2, 0, 8, null, null, 7, 4]`, `target = 5`, `k = 2`

- **Init:** `q = [5]`, `visited = {5}`.
- **`dist = 0`:** Pop `5` $\rightarrow$ push `6` (left), `2` (right), `3` (`parent[5]`). `q = [6, 2, 3]`.
- **`dist = 1`:**
  - Pop `6` (no unvisited neighbors).
  - Pop `2` $\rightarrow$ push `7`, `4`.
  - Pop `3` $\rightarrow$ push `1` (`5` already visited).
  - `q = [7, 4, 1]`, `dist` becomes `2 == k`.
- Drain `q` $\rightarrow$ `{7, 4, 1}`.

**Final Output:** `{7, 4, 1}`

### 4. Why This Works

Adding `parent[curr]` converts the binary tree into an implicit degree-$\le 3$ undirected graph in $O(n)$ without duplicating adjacency lists.

### 5. Important Edge Cases

- **`k == 0`:** `dist < k` is immediately false, draining `target` itself (`{target->val}`).
- **`k` larger than tree diameter:** `q` empties early and returns `{}`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | $O(n)$ parent mapping plus $O(n)$ BFS visiting each node at most once. |
| **Space** | $O(n)$ | `parent` map, `visited` set, and BFS queue hold at most $n$ nodes. |

> **Interview Pattern:** Tree-to-Undirected-Graph via `parent` Map (`{curr->left, curr->right, parent[curr]}`). Standard template whenever BFS needs to radiate upward as well as downward.
