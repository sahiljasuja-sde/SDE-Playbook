---
title: Lowest Common Ancestor of a Binary Tree II
order: 27
subsection: Paths and Ancestors
difficulty: Medium
leetcode: https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-tree-ii/
tags: [dsa, cpp, trees, dfs, lca]
---

# LeetCode 1644 — Lowest Common Ancestor of a Binary Tree II

**LeetCode:** [Lowest Common Ancestor of a Binary Tree II](https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-tree-ii/)

## Problem

Given the `root` of a binary tree, return the **lowest common ancestor (LCA)** of two given nodes, `p` and `q`. If **either node `p` or `q` does not exist** in the tree, return `nullptr`.

**Example:**
```text
Input:  root = [3, 5, 1, 6, 2, 0, 8, null, null, 7, 4], p = 5, q = 10
Output: nullptr
Explanation: Node 10 does not exist in the tree, so no common ancestor exists.
```

---

## Optimal Approach: Full-Tree Post-Order DFS with Existence Flags (`foundP`, `foundQ`)

### 1. Core Intuition

**Why LC 236's early-return fails here:** In LC 236, hitting `if (root == p) return root;` stops descending into `p`'s subtree. If `q` is **missing from the entire tree**, LC 236 would erroneously return `p` instead of `nullptr`!

**Fix — True Post-Order Traversal:**
1. Recurse into `left = dfs(node->left, p, q)` and `right = dfs(node->right, p, q)` **before** checking `node == p || node == q`.
2. If `node == p`, mark `foundP = true` and return `node`.
3. If `node == q`, mark `foundQ = true` and return `node`.
4. If `left && right`, return `node`; else return `left ? left : right`.
5. At the top level, return `(foundP && foundQ) ? candidate : nullptr`.

### 2. Optimal C++ Solution

```cpp
class Solution {
    bool foundP = false;
    bool foundQ = false;

    TreeNode* dfs(TreeNode* node, TreeNode* p, TreeNode* q) {
        if (!node) return nullptr;

        TreeNode* left = dfs(node->left, p, q);
        TreeNode* right = dfs(node->right, p, q);

        if (node == p) {
            foundP = true;
            return node;
        }
        if (node == q) {
            foundQ = true;
            return node;
        }

        if (left && right) return node;
        return left ? left : right;
    }

public:
    TreeNode* lowestCommonAncestor(TreeNode* root, TreeNode* p, TreeNode* q) {
        foundP = false;
        foundQ = false;
        TreeNode* lca = dfs(root, p, q);
        return (foundP && foundQ) ? lca : nullptr;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [3, 5, 1, 6, 2]`, `p = 5`, `q = 4` (where `4` is inside `5`'s subtree)

1. `dfs(5)` recurses down first: `dfs(4)` sets `foundQ = true` and returns `4`.
2. Back at `5`: `node == p` sets `foundP = true` and returns `5` (superseding `4`).
3. Back at `3`: `left = 5, right = nullptr` $\rightarrow$ returns `5`.
4. Top-level sees `foundP && foundQ == true` $\rightarrow$ returns `5`. If `4` had been absent, `foundQ` would remain `false` and top-level would return `nullptr`.

**Final Output:** Node `5` (or `nullptr` if `q` is absent)

### 4. Why This Works

Moving the `node == p` / `node == q` check **after** the recursive child calls guarantees every node in the tree is visited so neither `foundP` nor `foundQ` is skipped.

### 5. Important Edge Cases

- **`p == q` and `p` exists:** Both `if (node == p)` and `if (node == q)` must be checked separately (use two `if`s, **not** `else if`!) so both flags become `true`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single full post-order traversal of all $n$ nodes. |
| **Space** | $O(H)$ | Recursion stack depth bounded by tree height $H$. |

> **Interview Pattern:** Post-Order Verification LCA (`recurse first, match node second`). Never early-return on `node == p` when target existence in the tree is unguaranteed.
