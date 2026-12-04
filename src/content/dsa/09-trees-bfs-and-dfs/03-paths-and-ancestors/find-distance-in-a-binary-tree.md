---
title: Find Distance in a Binary Tree
order: 32
subsection: Paths and Ancestors
difficulty: Medium
leetcode: https://leetcode.com/problems/find-distance-in-a-binary-tree/
tags: [dsa, cpp, trees, dfs, lca]
---

# LeetCode 1740 — Find Distance in a Binary Tree

**LeetCode:** [Find Distance in a Binary Tree](https://leetcode.com/problems/find-distance-in-a-binary-tree/)

## Problem

Given the `root` of a binary tree and two integers `p` and `q`, return the **distance** (number of edges) between the nodes of value `p` and value `q` in the tree. All node values are unique, and both `p` and `q` exist in the tree.

**Example:**
```text
Input:  root = [3, 5, 1, 6, 2, 0, 8, null, null, 7, 4], p = 5, q = 0
Output: 3
Explanation: LCA(5, 0) is 3; dist(3, 5) = 1 and dist(3, 0) = 2 -> total distance = 1 + 2 = 3.
```

---

## Optimal Approach: LCA Decomposition (`dist(LCA, p) + dist(LCA, q)`)

### 1. Core Intuition

Every simple path between `p` and `q` in a tree passes uniquely through `lca = LCA(root, p, q)`:
$$\text{dist}(p, q) = \text{depth}(\text{lca} \rightarrow p) + \text{depth}(\text{lca} \rightarrow q)$$

1. Locate `lca` using standard post-order LCA search (matching by `node->val == p || node->val == q`).
2. Compute downward edge distance `depthFrom(lca, p, 0)` and `depthFrom(lca, q, 0)`, and return their sum.

### 2. Optimal C++ Solution

```cpp
class Solution {
    TreeNode* findLCA(TreeNode* node, int p, int q) {
        if (!node || node->val == p || node->val == q) {
            return node;
        }

        TreeNode* left = findLCA(node->left, p, q);
        TreeNode* right = findLCA(node->right, p, q);

        if (left && right) return node;
        return left ? left : right;
    }

    int depthFrom(TreeNode* node, int target, int dist) {
        if (!node) return -1;
        if (node->val == target) return dist;

        int leftDist = depthFrom(node->left, target, dist + 1);
        if (leftDist != -1) return leftDist;

        return depthFrom(node->right, target, dist + 1);
    }

public:
    int findDistance(TreeNode* root, int p, int q) {
        if (p == q) return 0;
        TreeNode* lca = findLCA(root, p, q);
        return depthFrom(lca, p, 0) + depthFrom(lca, q, 0);
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [3, 5, 1, 6, 2, 0, 8, null, null, 7, 4]`, `p = 5`, `q = 0`

1. `findLCA(3, 5, 0)` returns node `3`.
2. `depthFrom(3, 5, 0)` $\rightarrow$ left child `5` matches at `dist = 1`.
3. `depthFrom(3, 0, 0)` $\rightarrow$ right child `1` (`dist = 1`) $\rightarrow$ left child `0` matches at `dist = 2`.
4. Total distance: `1 + 2 = 3`.

**Final Output:** `3`

### 4. Why This Works

Decomposing pairwise tree distance through the LCA avoids constructing parent pointers or an undirected adjacency list while keeping runtime strictly $O(n)$ and auxiliary space $O(H)$.

### 5. Important Edge Cases

- **`p == q`:** Guarded at the top (`if (p == q) return 0;`), and also naturally yields `0 + 0 = 0`.
- **`p` is an ancestor of `q` (`p = 5, q = 4`):** `lca` is node `5`, `depthFrom(5, 5, 0) = 0`, `depthFrom(5, 4, 0) = 2`, returning `2`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | $O(n)$ to locate `lca` plus $O(n)$ to measure downward depths to `p` and `q`. |
| **Space** | $O(H)$ | Recursion stack depth bounded by tree height $H$. |

> **Interview Pattern:** Tree Metric via LCA (`dist(p, q) = depth(lca, p) + depth(lca, q)`). Standard formula for unweighted tree distances without parent links.
That completes Batch 2 (Files 17–32: Patterns 3 & 4 — Path Sums & Lowest Common Ancestor) of Trees_Master_Guide.pdf (06-trees/). Say next to generate Batch 3 (Files 33–48: Patterns 5 & 6 — BST Properties & Tree Construction/Serialization).
