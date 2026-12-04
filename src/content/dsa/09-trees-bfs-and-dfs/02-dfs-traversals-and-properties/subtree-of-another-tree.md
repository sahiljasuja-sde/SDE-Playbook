---
title: Subtree of Another Tree
order: 15
subsection: DFS Traversals and Properties
difficulty: Easy
leetcode: https://leetcode.com/problems/subtree-of-another-tree/
tags: [dsa, cpp, trees, dfs, recursion]
---

# LeetCode 572 — Subtree of Another Tree

**LeetCode:** [Subtree of Another Tree](https://leetcode.com/problems/subtree-of-another-tree/)

## Problem

Given the roots of two binary trees `root` and `subRoot`, return `true` if there is a subtree of `root` with the same structure and node values of `subRoot`, and `false` otherwise. (A subtree of `root` consists of a node in `root` and **all** of that node's descendants.)

**Example:**
```text
Input:  root = [3, 4, 5, 1, 2], subRoot = [4, 1, 2]
Output: true
Explanation: The subtree rooted at node 4 in root matches subRoot identically.
```

---

## Optimal Approach: Pre-Order Candidate Search + `isSameTree` Verification

### 1. Core Intuition

Every subtree of `root` is uniquely rooted at some node `u` in `root`:
1. If `!root`, return `false`.
2. If `isSameTree(root, subRoot)` succeeds, return `true`.
3. Otherwise recursively test `isSubtree(root->left, subRoot) || isSubtree(root->right, subRoot)`.

### 2. Optimal C++ Solution

```cpp
class Solution {
    bool isSameTree(TreeNode* p, TreeNode* q) {
        if (!p && !q) return true;
        if (!p || !q || p->val != q->val) return false;
        return isSameTree(p->left, q->left) && isSameTree(p->right, q->right);
    }

public:
    bool isSubtree(TreeNode* root, TreeNode* subRoot) {
        if (!subRoot) return true;
        if (!root) return false;

        if (isSameTree(root, subRoot)) return true;
        return isSubtree(root->left, subRoot) || isSubtree(root->right, subRoot);
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [3, 4, 5, 1, 2]`, `subRoot = [4, 1, 2]`

- At `3`: `isSameTree(3, 4)` fails immediately (`3 != 4`).
- Recurse left to `4`: `isSameTree(4, 4)` checks `4 == 4`, `1 == 1`, `2 == 2` $\rightarrow$ returns `true`.

### 4. Why This Works

`isSameTree` requires both left and right children of matching leaves to be `nullptr`, guaranteeing that `subRoot` is not merely a prefix fragment of a larger subtree.

### 5. Important Edge Cases

- **Extra descendant under a matching leaf (`root = [3, 4, 5, 1, 2, null, null, null, null, 0]`, `subRoot = [4, 1, 2]`):** `isSameTree` sees `2->left = 0 != nullptr` and returns `false`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \cdot m)$ | Up to $n$ candidate roots in `root`, each checked in $O(m)$ against `subRoot` ($O(n + m)$ possible with Merkle/tree serialization hashing). |
| **Space** | $O(H)$ | Recursion stack depth bounded by the height of `root`. |

> **Interview Pattern:** Root-Anchored Subtree Matching (`isSameTree(u, subRoot)` across all `u` in `root`).
