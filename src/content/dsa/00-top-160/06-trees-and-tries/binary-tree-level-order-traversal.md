---
title: Binary Tree Level Order Traversal
order: 61
subsection: "Trees & Tries"
difficulty: Medium
leetcode: https://leetcode.com/problems/binary-tree-level-order-traversal/
tags: [dsa, cpp, faang-160, trees, binary-tree, bfs]
---

# LeetCode 102 — Binary Tree Level Order Traversal

**LeetCode:** [Binary Tree Level Order Traversal](https://leetcode.com/problems/binary-tree-level-order-traversal/)

## Problem

Given the `root` of a binary tree, return the **level order traversal** of its nodes' values (i.e., from left to right, level by level).

**Example:**
```text
Input:  root = [3, 9, 20, null, null, 15, 7]
Output: {{3}, {9, 20}, {15, 7}}
Explanation: Snapshot queue.size() at the start of each outer loop iteration to isolate one depth level at a time.
```

---

## Optimal Approach: Level-Batched FIFO Queue BFS

### 1. Core Intuition

Standard Breadth-First Search visits nodes in non-decreasing depth order. To partition the flat FIFO stream into per-level buckets:
1. If `root == nullptr`, return `{}`.
2. Push `root` into `queue<TreeNode*> q`.
3. While `!q.empty()`:
   - Snapshot `int levelSize = static_cast<int>(q.size())` (every node currently in `q` belongs to the exact same depth).
   - Pop `levelSize` nodes, append their values to `vector<int> level`, and enqueue their non-null `left` and `right` children for the next level.
   - Move `level` into `res`.

### 2. Optimal C++ Solution

```cpp
#include <queue>
#include <utility>
#include <vector>
using namespace std;

struct TreeNode {
    int val;
    TreeNode* left;
    TreeNode* right;
    TreeNode() : val(0), left(nullptr), right(nullptr) {}
    TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
    TreeNode(int x, TreeNode* left, TreeNode* right) : val(x), left(left), right(right) {}
};

class Solution {
public:
    vector<vector<int>> levelOrder(TreeNode* root) {
        vector<vector<int>> res;
        if (root == nullptr) return res;

        queue<TreeNode*> q;
        q.push(root);

        while (!q.empty()) {
            int levelSize = static_cast<int>(q.size());
            vector<int> level;
            level.reserve(levelSize);

            for (int i = 0; i < levelSize; ++i) {
                TreeNode* curr = q.front();
                q.pop();
                level.push_back(curr->val);

                if (curr->left != nullptr) q.push(curr->left);
                if (curr->right != nullptr) q.push(curr->right);
            }

            res.push_back(std::move(level));
        }

        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [3, 9, 20, null, null, 15, 7]`

- Level 0 (`levelSize = 1`): pops `3`, pushes `9, 20` $\rightarrow$ `res = {{3}}`.
- Level 1 (`levelSize = 2`): pops `9`, pops `20` (pushes `15, 7`) $\rightarrow$ `res = {{3}, {9, 20}}`.
- Level 2 (`levelSize = 2`): pops `15`, pops `7` $\rightarrow$ `res = {{3}, {9, 20}, {15, 7}}`.

**Final Output:** `{{3}, {9, 20}, {15, 7}}`

### 4. Why This Works

Freezing `levelSize = q.size()` **before** the inner `for` loop prevents newly enqueued children from mixing into the current level's iteration count.

### 5. Important Edge Cases & Follow-Ups

- **Empty tree (`root == nullptr`):** Guarded upfront to avoid pushing `nullptr` into `q`.
- **Follow-up — Zigzag Level Order Traversal (LC 103):** Identical BFS; pre-allocate `vector<int> level(levelSize)` and write to `leftToRight ? i : (levelSize - 1 - i)`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Every node is enqueued and dequeued once in $O(1)$ time. |
| **Space** | $O(w)$ | Queue holds at most the maximum tree width $w$ ($O(n)$ for a complete binary tree's bottom level). |

> **Interview Pattern:** Level-Snapshotted BFS (`int sz = q.size(); for (int i = 0; i < sz; ++i)`). Foundation for Right Side View (LC 199), Zigzag Traversal (LC 103), and Minimum Depth (LC 111).
