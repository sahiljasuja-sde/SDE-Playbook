---
title: Lowest Common Ancestor of a Binary Tree
order: 60
subsection: "Trees & Tries"
difficulty: Medium
leetcode: https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-tree/
tags: [dsa, cpp, faang-160, trees, binary-tree, dfs]
---

# LeetCode 236 — Lowest Common Ancestor of a Binary Tree

**LeetCode:** [Lowest Common Ancestor of a Binary Tree](https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-tree/)

## Problem

Given a general **binary tree** (not necessarily a BST), find the **lowest common ancestor (LCA)** of two given nodes `p` and `q` in the tree. A node is allowed to be a descendant of itself.

**Example:**
```text
Input:  root = [3, 5, 1, 6, 2, 0, 8, null, null, 7, 4], p = 5, q = 1
Output: 3
Explanation: Node 5 is found in the left subtree and node 1 in the right subtree, so root 3 is their LCA.
```

---

## Optimal Approach: Single-Pass Post-Order Bubbling DFS

### 1. Core Intuition

Define `lowestCommonAncestor(root, p, q)` to return:
- `nullptr` if neither `p` nor `q` exists in `root`'s subtree;
- `p` (or `q`) if only one of them exists in `root`'s subtree;
- The **LCA node** if both `p` and `q` exist in `root`'s subtree.

1. **Base case:** If `root == nullptr || root == p || root == q`, return `root` immediately (if `q` is inside `p`'s subtree, `p` itself is the LCA, so returning `p` early is exact!).
2. Recurse `left = lowestCommonAncestor(root->left, p, q)` and `right = lowestCommonAncestor(root->right, p, q)`.
3. If `left != nullptr && right != nullptr`, `p` and `q` were found in opposite subtrees—`root` is their LCA! Otherwise return whichever of `left` or `right` is non-null.

### 2. Optimal C++ Solution

```cpp
struct TreeNode {
    int val;
    TreeNode* left;
    TreeNode* right;
    TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
};

class Solution {
public:
    TreeNode* lowestCommonAncestor(TreeNode* root, TreeNode* p, TreeNode* q) {
        if (root == nullptr || root == p || root == q) {
            return root;
        }

        TreeNode* left = lowestCommonAncestor(root->left, p, q);
        TreeNode* right = lowestCommonAncestor(root->right, p, q);

        if (left != nullptr && right != nullptr) {
            return root;
        }
        return (left != nullptr) ? left : right;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [3, 5, 1, 6, 2, 0, 8, null, null, 7, 4]`, `p = 5`, `q = 4`

- At `3`: calls `left` (`5`) and `right` (`1`).
- At `5`: matches `root == p` $\rightarrow$ returns `5` immediately without needing to scan below `5`.
- At `1`: neither `5` nor `4` exists in `1`'s subtree $\rightarrow$ returns `nullptr`.
- Back at `3`: `left = 5`, `right = nullptr` $\rightarrow$ returns `5` (which is indeed the LCA of `5` and `4`!).

**Final Output:** Node `5`

### 4. Why This Works

Because both `p` and `q` are guaranteed to exist in the tree, returning early upon hitting `p` or `q` accurately bubbles up `p` whether `q` lies beneath `p` or in another branch where `right` will also return non-null.

### 5. Important Edge Cases & Follow-Ups

- **Follow-up — `p` or `q` might NOT exist in the tree (LC 1644):** You cannot short-circuit early at `root == p || root == q`; you must traverse both subtrees first and track `foundP` and `foundQ` booleans before returning the LCA.
- **Follow-up — Nodes have `parent` pointers (LC 1650):** Equivalent to Intersection of Two Linked Lists (LC 160) in $O(h)$ time and $O(1)$ space.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Visits each node in the binary tree at most once. |
| **Space** | $O(h)$ | Recursion call stack bounded by tree height $h$. |

> **Interview Pattern:** Post-Order Bubbling Consensus (`if (left && right) return root; return left ? left : right;`). Clarify with your interviewer whether `p` and `q` are guaranteed present in the tree.
