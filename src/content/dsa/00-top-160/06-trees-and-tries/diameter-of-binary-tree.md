---
title: Diameter of Binary Tree
order: 55
subsection: "Trees & Tries"
difficulty: Easy
leetcode: https://leetcode.com/problems/diameter-of-binary-tree/
tags: [dsa, cpp, faang-160, trees, binary-tree, dfs]
---

# LeetCode 543 — Diameter of Binary Tree

**LeetCode:** [Diameter of Binary Tree](https://leetcode.com/problems/diameter-of-binary-tree/)

## Problem

Given the `root` of a binary tree, return the **length of the diameter** of the tree. The diameter of a binary tree is the **length (number of edges)** of the longest path between any two nodes in a tree. This path may or may not pass through the `root`.

**Example:**
```text
Input:  root = [1, 2, 3, 4, 5]
Output: 3
Explanation: Path 4 -> 2 -> 1 -> 3 (or 5 -> 2 -> 1 -> 3) has 3 edges.
```

---

## Optimal Approach: Single-Pass Post-Order Height + Global Max Path Update

### 1. Core Intuition

Every simple path in a tree has a unique **highest turning node** (its lowest common ancestor). For any node `u`, the longest path peaking at `u` connects the deepest leaf in `u->left` to the deepest leaf in `u->right`, spanning `leftHeight + rightHeight` edges:
1. Run a post-order helper `height(node)` that returns the node-count height `1 + max(lh, rh)` to its parent.
2. Inside `height(node)`, update `maxEdges = max(maxEdges, lh + rh)` across every visited node.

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
    int maxEdges = 0;

    int height(TreeNode* node) {
        if (node == nullptr) return 0;

        int lh = height(node->left);
        int rh = height(node->right);
        maxEdges = max(maxEdges, lh + rh);

        return 1 + max(lh, rh);
    }

public:
    int diameterOfBinaryTree(TreeNode* root) {
        maxEdges = 0;
        height(root);
        return maxEdges;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [1, 2, 3, 4, 5]`

- `height(4) = 1`, `height(5) = 1` (`maxEdges = 0`).
- At node `2`: `lh = 1, rh = 1` $\rightarrow$ `maxEdges = max(0, 1 + 1) = 2`, returns `2`.
- `height(3) = 1`.
- At node `1`: `lh = 2, rh = 1` $\rightarrow$ `maxEdges = max(2, 2 + 1) = 3`, returns `3`.

**Final Output:** `3`

### 4. Why This Works

Piggybacking `maxEdges = max(maxEdges, lh + rh)` onto the standard height DFS evaluates every node as a potential path apex in a single $O(n)$ pass instead of calling `maxDepth` repeatedly in $O(n^2)$ time.

### 5. Important Edge Cases & Follow-Ups

- **Single-node tree (`[1]`):** `lh = 0, rh = 0` $\rightarrow$ returns `0` edges.
- **Diameter does not pass through `root`:** Because `maxEdges` is updated at *every* internal node, paths confined inside a deep left or right subtree are captured automatically.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Computes height and updates diameter for every node in one post-order traversal. |
| **Space** | $O(h)$ | Recursion call stack proportional to tree height $h$. |

> **Interview Pattern:** Dual-Value Post-Order DFS (return single-branch `1 + max(lh, rh)` upward; update cross-branch `lh + rh` globally). Same pattern powers LC 124 (Binary Tree Maximum Path Sum).
