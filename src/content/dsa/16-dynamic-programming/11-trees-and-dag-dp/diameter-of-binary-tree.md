---
title: Diameter of Binary Tree
order: 1093
difficulty: Easy
leetcode: https://leetcode.com/problems/diameter-of-binary-tree/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, tree-dp, dfs]
subsection: "Dynamic Programming - Trees and DAG DP"
---

# LeetCode 543 — Diameter of Binary Tree

**LeetCode:** [Diameter of Binary Tree](https://leetcode.com/problems/diameter-of-binary-tree/)

## Problem

Given the `root` of a binary tree, return *the length of the **diameter** of the tree*. The **diameter** of a binary tree is the **length** of the longest path between any two nodes in a tree. This path may or may not pass through the `root`. The **length** of a path between two nodes is represented by the number of edges between them.

**Example:**
```text
Input:  root = [1, 2, 3, 4, 5]
Output: 3
Explanation: Path 4 -> 2 -> 1 -> 3 (or 5 -> 2 -> 1 -> 3) spans 3 edges.
```

---

## Optimal Approach: Postorder Subtree-Depth DP ($O(N)$)

### 1. Core Intuition

The longest simple path turning at `node` consists of the deepest downward chain in `node->left` (having `leftDepth` edges) connected through `node` to the deepest downward chain in `node->right` (having `rightDepth` edges), totaling `leftDepth + rightDepth` edges:
- Define `maxDepth(node)` as the number of **nodes** on the longest downward root-to-leaf path in `node`'s subtree (`0` for `nullptr`).
- Then `leftDepth = maxDepth(node->left)` and `rightDepth = maxDepth(node->right)` directly equal the downward **edge counts** from `node` into its left and right subtrees:
  $$\text{diameter} = \max(\text{diameter},\; \text{leftDepth} + \text{rightDepth}), \qquad \text{return } 1 + \max(\text{leftDepth},\; \text{rightDepth})$$

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
using namespace std;

class Solution {
    int diameter = 0;

    int maxDepth(TreeNode* node) {
        if (node == nullptr) {
            return 0;
        }

        int leftDepth = maxDepth(node->left);
        int rightDepth = maxDepth(node->right);

        diameter = max(diameter, leftDepth + rightDepth);
        return 1 + max(leftDepth, rightDepth);
    }

public:
    int diameterOfBinaryTree(TreeNode* root) {
        maxDepth(root);
        return diameter;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [1, 2, 3, 4, 5]`

- Leaves `4` and `5`: `leftDepth = 0, rightDepth = 0` $\rightarrow$ `diameter = 0`, each returns `1`.
- Node `2`: `leftDepth = 1, rightDepth = 1` $\rightarrow$ `diameter = max(0, 1 + 1) = 2`, returns `1 + max(1, 1) = 2`.
- Leaf `3`: `leftDepth = 0, rightDepth = 0` $\rightarrow$ returns `1`.
- Root `1`: `leftDepth = 2, rightDepth = 1` $\rightarrow$ `diameter = max(2, 2 + 1) = 3`, returns `3`.

**Final Output:** `3`

### 4. Why This Works

Counting `nullptr` as depth `0` makes `maxDepth(child)` equal the exact number of edges on the longest path starting at `node` and descending through `child`, avoiding off-by-one edge adjustments.

### 5. Important Edge Cases & Follow-Ups

- **Single node (`root = [1]`):** `leftDepth = 0, rightDepth = 0`, returns `diameter = 0` edges.
- **Diameter does not pass through `root`:** A deep unbalanced left subtree is still captured at its local LCA node before reaching `root`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(N)$ | Computes height and updates diameter in one postorder pass. |
| **Space** | $O(H)$ | Recursion stack proportional to tree height $H$. |

> **Interview Pattern:** Unit-Weight Path-Turning Tree DP (`diameter = max(diameter, leftH + rightH)`).
