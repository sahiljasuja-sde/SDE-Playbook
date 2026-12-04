---
title: Maximum Depth of Binary Tree
order: 54
subsection: "Trees & Tries"
difficulty: Easy
leetcode: https://leetcode.com/problems/maximum-depth-of-binary-tree/
tags: [dsa, cpp, faang-160, trees, binary-tree, dfs, bfs]
---

# LeetCode 104 — Maximum Depth of Binary Tree

**LeetCode:** [Maximum Depth of Binary Tree](https://leetcode.com/problems/maximum-depth-of-binary-tree/)

## Problem

Given the `root` of a binary tree, return its **maximum depth**—the number of nodes along the longest path from the root node down to the farthest leaf node.

**Example:**
```text
Input:  root = [3, 9, 20, null, null, 15, 7]
Output: 3
Explanation: The longest root-to-leaf path is 3 -> 20 -> 15 (or 7), spanning 3 nodes.
```

---

## Optimal Approach: Post-Order Recursive Height Aggregation

### 1. Core Intuition

The depth of any subtree rooted at `node` is `1` (for `node` itself) plus the taller of its left and right subtrees:
$$\text{depth}(\text{node}) = 1 + \max(\text{depth}(\text{node}\rightarrow\text{left}),\; \text{depth}(\text{node}\rightarrow\text{right}))$$
with base case $\text{depth}(\text{nullptr}) = 0$.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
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
    int maxDepth(TreeNode* root) {
        if (root == nullptr) return 0;
        return 1 + max(maxDepth(root->left), maxDepth(root->right));
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [3, 9, 20, null, null, 15, 7]`

- `maxDepth(9)`: `1 + max(0, 0) = 1`.
- `maxDepth(15)`: `1`, `maxDepth(7)`: `1`.
- `maxDepth(20)`: `1 + max(1, 1) = 2`.
- `maxDepth(3)`: `1 + max(1, 2) = 3`.

**Final Output:** `3`

### 4. Why This Works

Post-order recursion computes each child's exact subtree height before combining them at the parent, visiting every node once.

### 5. Important Edge Cases & Follow-Ups

- **Empty tree (`root == nullptr`):** Returns `0` (0 nodes).
- **Follow-up — Minimum Depth of Binary Tree (LC 111):** Unlike `maxDepth`, a node with only *one* child is **not** a leaf—you must not take `min(0, childDepth)` when one child is `nullptr`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Visits each of the $n$ nodes once. |
| **Space** | $O(h)$ | Call stack depth equals tree height $h$ ($O(\log n)$ balanced, $O(n)$ worst-case). |

> **Interview Pattern:** Bottom-Up Subtree Height (`1 + max(dfs(left), dfs(right))`). Fundamental building block for Diameter (LC 543) and Balance Check (LC 110).
