---
title: Binary Tree Level Order Traversal
order: 1
subsection: BFS and Level Order
difficulty: Medium
leetcode: https://leetcode.com/problems/binary-tree-level-order-traversal/
tags: [dsa, cpp, trees, bfs, queue]
---

# LeetCode 102 — Binary Tree Level Order Traversal

**LeetCode:** [Binary Tree Level Order Traversal](https://leetcode.com/problems/binary-tree-level-order-traversal/)

## Problem

Given the `root` of a binary tree, return the **level order traversal** of its nodes' values (from left to right, level by level).

**Example:**
```text
Input:  root = [3, 9, 20, null, null, 15, 7]
Output: {{3}, {9, 20}, {15, 7}}
Explanation: Depth 0 has {3}, depth 1 has {9, 20}, and depth 2 has {15, 7}.
```

---

## Optimal Approach: Queue BFS with Level-Size Snapshot

### 1. Core Intuition

Use a FIFO `std::queue<TreeNode*>` to process nodes in increasing order of depth:
1. Push `root` if non-null.
2. At the start of each outer `while (!q.empty())` iteration, **freeze `int sz = static_cast<int>(q.size())`**. That snapshot equals the exact number of nodes belonging to the current depth level.
3. Pop `sz` nodes, append each node's `val` to `level`, and push its non-null `left` and `right` children for the next level.

### 2. Optimal C++ Solution

```cpp
#include <queue>
#include <vector>
using namespace std;

class Solution {
public:
    vector<vector<int>> levelOrder(TreeNode* root) {
        if (!root) return {};

        vector<vector<int>> res;
        queue<TreeNode*> q;
        q.push(root);

        while (!q.empty()) {
            int sz = static_cast<int>(q.size());
            vector<int> level;
            level.reserve(sz);

            for (int i = 0; i < sz; ++i) {
                TreeNode* curr = q.front();
                q.pop();

                level.push_back(curr->val);
                if (curr->left) q.push(curr->left);
                if (curr->right) q.push(curr->right);
            }

            res.push_back(std::move(level));
        }

        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [3, 9, 20, null, null, 15, 7]`

- **Init:** `q = [3]`.
- **Level 0 (`sz = 1`):** Pop `3` (`level = {3}`), push `9`, `20` $\rightarrow$ `q = [9, 20]`.
- **Level 1 (`sz = 2`):** Pop `9` (`level = {9}`), pop `20` (`level = {9, 20}`), push `15`, `7` $\rightarrow$ `q = [15, 7]`.
- **Level 2 (`sz = 2`):** Pop `15`, pop `7` (`level = {15, 7}`), no children $\rightarrow$ `q = []`.

**Final Output:** `{{3}, {9, 20}, {15, 7}}`

### 4. Why This Works

Because every node at depth $d$ is enqueued before any node at depth $d + 1$, freezing `q.size()` at the top of each iteration isolates level boundaries without sentinel `nullptr` markers.

### 5. Important Edge Cases

- **Empty tree (`root == nullptr`):** Guarded on line 1, returning `{}`.
- **Single-node tree (`[1]`):** Returns `{{1}}`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Every node is pushed and popped from the queue once. |
| **Space** | $O(n)$ | Queue holds at most one full level ($n / 2$ leaves in a complete binary tree). |

> **Interview Pattern:** Level-Size Frozen Queue BFS (`int sz = q.size()`). Capture `q.size()` before the inner loop whenever layer-by-layer grouping or per-level metrics are required.
