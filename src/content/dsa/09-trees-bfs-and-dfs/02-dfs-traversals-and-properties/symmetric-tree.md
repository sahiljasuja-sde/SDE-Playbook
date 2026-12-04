---
title: Symmetric Tree
order: 14
subsection: DFS Traversals and Properties
difficulty: Easy
leetcode: https://leetcode.com/problems/symmetric-tree/
tags: [dsa, cpp, trees, dfs, recursion]
---

# LeetCode 101 — Symmetric Tree

**LeetCode:** [Symmetric Tree](https://leetcode.com/problems/symmetric-tree/)

## Problem

Given the `root` of a binary tree, check whether it is a **mirror of itself** (symmetric around its center).

**Example:**
```text
Input:  root = [1, 2, 2, 3, 4, 4, 3]
Output: true
Explanation: Left subtree [2, 3, 4] is the mirror reflection of right subtree [2, 4, 3].
```

---

## Optimal Approach: Cross-Child Mirror Recursion (`isMirror(t1, t2)`)

### 1. Core Intuition

Two subtrees `t1` and `t2` are mirror reflections iff:
1. Both are `nullptr`, OR both are non-null with `t1->val == t2->val`, AND
2. Outer children match (`isMirror(t1->left, t2->right)`), AND
3. Inner children match (`isMirror(t1->right, t2->left)`).

### 2. Optimal C++ Solution

```cpp
class Solution {
    bool isMirror(TreeNode* t1, TreeNode* t2) {
        if (!t1 && !t2) return true;
        if (!t1 || !t2 || t1->val != t2->val) return false;
        return isMirror(t1->left, t2->right) && isMirror(t1->right, t2->left);
    }

public:
    bool isSymmetric(TreeNode* root) {
        if (!root) return true;
        return isMirror(root->left, root->right);
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [1, 2, 2, 3, 4, 4, 3]`

- `isMirror(left=2, right=2)`: `2 == 2` $\rightarrow$ checks:
  - Outer: `isMirror(3, 3)` $\rightarrow$ `true`.
  - Inner: `isMirror(4, 4)` $\rightarrow$ `true`.
- Returns `true`.

### 4. Why This Works

Swapping `(left, right)` in the recursive calls verifies reflectional symmetry across the vertical axis passing through `root`.

### 5. Important Edge Cases

- **Asymmetric single child (`[1, 2, 2, null, 3, null, 3]`):** `isMirror(2->left=null, 2->right=3)` catches `!t1` and returns `false`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Each pair of mirrored nodes is compared once. |
| **Space** | $O(H)$ | Recursion stack depth bounded by tree height $H$. |

> **Interview Pattern:** Cross-Child Reflection Helper (`isMirror(t1->left, t2->right) && isMirror(t1->right, t2->left)`).
