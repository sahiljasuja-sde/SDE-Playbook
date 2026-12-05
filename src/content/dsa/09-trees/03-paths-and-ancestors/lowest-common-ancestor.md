---
title: Lowest Common Ancestor of a Binary Tree
order: 25
subsection: Paths and Ancestors
difficulty: Medium
leetcode: https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-tree/
tags: [dsa, cpp, trees, dfs, lca]
---

# LeetCode 236 — Lowest Common Ancestor of a Binary Tree

**LeetCode:** [Lowest Common Ancestor of a Binary Tree](https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-tree/)

## Problem

Given a binary tree, find the **lowest common ancestor (LCA)** of two given nodes `p` and `q` in the tree (where a node is allowed to be a descendant of itself). Both `p` and `q` are guaranteed to exist in the tree.

**Example:**
```text
Input:  root = [3, 5, 1, 6, 2, 0, 8, null, null, 7, 4], p = 5, q = 1
Output: 3
Explanation: Node 5 is in the left subtree of 3 and node 1 is in the right subtree of 3; their LCA is 3.
```

---

## Optimal Approach: Post-Order Subtree Divergence Search

### 1. Core Intuition

Search `root` recursively:
1. **Base case:** If `!root || root == p || root == q`, return `root` immediately.
   *(If `root == p` and `q` lies inside `p`'s subtree, `p` itself is the LCA, so returning `p` immediately is both valid and optimal!)*
2. Recursively search `left = lowestCommonAncestor(root->left, p, q)` and `right = lowestCommonAncestor(root->right, p, q)`.
3. **Divergence check:**
   - If `left != nullptr && right != nullptr`, `p` and `q` were found in **opposite** subtrees—meaning `root` is their exact split point (LCA)! Return `root`.
   - Otherwise return whichever child pointer is non-null (`left ? left : right`).

### 2. Optimal C++ Solution

```cpp
class Solution {
public:
    TreeNode* lowestCommonAncestor(TreeNode* root, TreeNode* p, TreeNode* q) {
        if (!root || root == p || root == q) {
            return root;
        }

        TreeNode* left = lowestCommonAncestor(root->left, p, q);
        TreeNode* right = lowestCommonAncestor(root->right, p, q);

        if (left && right) {
            return root;
        }
        return left ? left : right;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [3, 5, 1, 6, 2, 0, 8, null, null, 7, 4]`, `p = 5`, `q = 4`

- At `3`: calls `left = LCA(5, 5, 4)` and `right = LCA(1, 5, 4)`.
- `LCA(5, 5, 4)` hits `root == p` immediately and returns node `5`.
- `LCA(1, 5, 4)` searches `{1, 0, 8}`, finds neither, and returns `nullptr`.
- Back at `3`: `left = 5`, `right = nullptr` $\rightarrow$ returns `left` (`5`), which is indeed the LCA since `4` is a descendant of `5`.

**Final Output:** Node `5`

### 4. Why This Works

Because `p` and `q` are guaranteed to be present in the tree, encountering one at `root` means either the other sits in the sibling subtree (caught by `if (left && right) return root` higher up) or sits beneath `root` (making `root` itself the LCA).

### 5. Important Edge Cases

- **`p` is an ancestor of `q`:** Base case `root == p` short-circuits downward search and returns `p` directly.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Visits each node at most once. |
| **Space** | $O(H)$ | Recursion stack depth bounded by tree height $H$. |

> **Interview Pattern:** Post-Order Split-Point Detection (`if (left && right) return root; return left ? left : right;`). Canonical template for general binary tree LCA queries.
