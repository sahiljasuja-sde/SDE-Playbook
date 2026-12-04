---
title: Boundary of Binary Tree
order: 69
subsection: Tree Transformations and Boundaries
difficulty: Medium
leetcode: https://leetcode.com/problems/boundary-of-binary-tree/
tags: [dsa, cpp, trees, dfs]
---

# LeetCode 545 — Boundary of Binary Tree

**LeetCode:** [Boundary of Binary Tree](https://leetcode.com/problems/boundary-of-binary-tree/)

## Problem Overview

Return the **anti-clockwise boundary** of a binary tree starting at `root`, formed by concatenating the root, the left boundary (top-down, excluding leaves), all leaf nodes (left-to-right), and the right boundary (bottom-up, excluding leaves) without duplicates.

**Example:**
```text
Input:  root = [1, 2, 3, 4, 5, 6, null, null, null, 7, 8, 9, 10]
Output: {1, 2, 4, 7, 8, 9, 10, 6, 3}
Explanation: Root (1) + Left boundary (2) + Leaves (4, 7, 8, 9, 10) + Reversed right boundary (6, 3).
```

---

## Optimal Approach: Three-Phase Boundary Decomposition (Left Spine + Leaves + Reversed Right Spine)

### 1. Core Intuition

Split the boundary into four non-overlapping components so corner leaves are never counted twice:
1. **Root:** If `!isLeaf(root)`, push `root->val`.
2. **Left boundary (excluding leaves):** Start at `curr = root->left`; while `curr && !isLeaf(curr)`, push `curr->val` and step `curr = curr->left ? curr->left : curr->right`.
3. **Leaves (left-to-right):** Run pre-order DFS collecting every node where `!node->left && !node->right`.
4. **Right boundary (bottom-up, excluding leaves):** Start at `curr = root->right`; while `curr && !isLeaf(curr)`, collect `curr->val` into a temporary buffer `rightSide` stepping `curr = curr->right ? curr->right : curr->left`, then append `rightSide` in reverse.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
    bool isLeaf(TreeNode* node) const {
        return node && !node->left && !node->right;
    }

    void addLeftBoundary(TreeNode* root, vector<int>& res) {
        TreeNode* curr = root->left;
        while (curr && !isLeaf(curr)) {
            res.push_back(curr->val);
            curr = curr->left ? curr->left : curr->right;
        }
    }

    void addLeaves(TreeNode* node, vector<int>& res) {
        if (!node) return;
        if (isLeaf(node)) {
            res.push_back(node->val);
            return;
        }
        addLeaves(node->left, res);
        addLeaves(node->right, res);
    }

    void addRightBoundary(TreeNode* root, vector<int>& res) {
        vector<int> rightSide;
        TreeNode* curr = root->right;
        while (curr && !isLeaf(curr)) {
            rightSide.push_back(curr->val);
            curr = curr->right ? curr->right : curr->left;
        }
        for (int i = static_cast<int>(rightSide.size()) - 1; i >= 0; --i) {
            res.push_back(rightSide[i]);
        }
    }

public:
    vector<int> boundaryOfBinaryTree(TreeNode* root) {
        if (!root) return {};

        vector<int> res;
        if (!isLeaf(root)) {
            res.push_back(root->val);
        }

        addLeftBoundary(root, res);
        addLeaves(root, res);
        addRightBoundary(root, res);
        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [1, 2, 3, 4, 5, 6, null, null, null, 7, 8, 9, 10]`

1. Root `1` is not a leaf $\rightarrow$ `res = {1}`.
2. `addLeftBoundary`: visits `2` (`4` is a leaf, stops) $\rightarrow$ `res = {1, 2}`.
3. `addLeaves`: collects leaves left-to-right `4, 7, 8, 9, 10` $\rightarrow$ `res = {1, 2, 4, 7, 8, 9, 10}`.
4. `addRightBoundary`: walks `3 -> 6` (`9` is a leaf, stops), reverses `{3, 6}` to `{6, 3}` $\rightarrow$ `res = {1, 2, 4, 7, 8, 9, 10, 6, 3}`.

**Final Output:** `{1, 2, 4, 7, 8, 9, 10, 6, 3}`

### 4. Why This Works

Explicitly excluding leaves from the root, left-boundary, and right-boundary passes delegates all leaf ownership to `addLeaves`, preventing duplicate corner entries.

### 5. Important Edge Cases

- **Single-node tree (`[1]`):** `isLeaf(root)` is `true`, so step 1 skips `1` and `addLeaves` adds `1` once (`{1}`).
- **Root has no left subtree (`[1, null, 2, 3, 4]`):** `addLeftBoundary` immediately sees `root->left == nullptr`, so the left boundary is empty (the right subtree's nodes are **not** treated as left boundary).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Left and right boundary walks take $O(H)$ and `addLeaves` visits each node once in $O(n)$. |
| **Space** | $O(H)$ | Recursion stack and `rightSide` buffer bounded by tree height $H$. |

> **Interview Pattern:** Leaf-Partitioned Perimeter Traversal. Always exclude leaf nodes during left/right spine walks so the leaf DFS collects every bottom vertex exactly once.
