---
title: Validate Binary Search Tree
order: 63
subsection: "Trees & Tries"
difficulty: Medium
leetcode: https://leetcode.com/problems/validate-binary-search-tree/
tags: [dsa, cpp, faang-160, trees, bst, dfs]
---

# LeetCode 98 — Validate Binary Search Tree

**LeetCode:** [Validate Binary Search Tree](https://leetcode.com/problems/validate-binary-search-tree/)

## Problem

Given the `root` of a binary tree, determine if it is a **valid binary search tree (BST)**:
- The left subtree of a node contains only nodes with keys **strictly less** than the node's key.
- The right subtree of a node contains only nodes with keys **strictly greater** than the node's key.
- Both the left and right subtrees must also be binary search trees.

**Example:**
```text
Input:  root = [5, 1, 4, null, null, 3, 6]
Output: false
Explanation: Node 3 lies in the right subtree of 5, violating the global lower bound 3 > 5.
```

---

## Optimal Approach: Top-Down Open Interval `(minVal, maxVal)` DFS

### 1. Core Intuition

Checking only `node->left->val < node->val < node->right->val` is a classic bug because **every** descendant in the right subtree of `5` must also be `> 5`. Propagate strict open bounds `(low, high)` down the recursion:
1. Start at `root` with `(-infinity, +infinity)` using `LLONG_MIN` and `LLONG_MAX` so `INT_MIN` and `INT_MAX` node values are handled without overflow.
2. At `node`, verify `low < node->val && node->val < high`.
3. Recurse left with updated upper bound `(low, node->val)` and right with updated lower bound `(node->val, high)`.

### 2. Optimal C++ Solution

```cpp
#include <climits>

struct TreeNode {
    int val;
    TreeNode* left;
    TreeNode* right;
    TreeNode() : val(0), left(nullptr), right(nullptr) {}
    TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
    TreeNode(int x, TreeNode* left, TreeNode* right) : val(x), left(left), right(right) {}
};

class Solution {
    bool validate(TreeNode* node, long long low, long long high) {
        if (node == nullptr) return true;

        if (node->val <= low || node->val >= high) {
            return false;
        }

        return validate(node->left, low, node->val) &&
               validate(node->right, node->val, high);
    }

public:
    bool isValidBST(TreeNode* root) {
        return validate(root, LLONG_MIN, LLONG_MAX);
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [5, 1, 4, null, null, 3, 6]`

- `validate(5, LLONG_MIN, LLONG_MAX)`: valid $\rightarrow$ left `(LLONG_MIN, 5)`, right `(5, LLONG_MAX)`.
- `validate(1, LLONG_MIN, 5)`: `1` in `(LLONG_MIN, 5)` $\rightarrow$ valid.
- `validate(4, 5, LLONG_MAX)`: `4 <= 5` $\rightarrow$ returns `false` immediately!

**Final Output:** `false`

### 4. Why This Works

Using `long long` sentinels (`LLONG_MIN`, `LLONG_MAX`) avoids false failures when legitimate node values equal `INT_MIN` (`-2147483648`) or `INT_MAX` (`2147483647`).

### 5. Important Edge Cases & Follow-Ups

- **Duplicate values (`[2, 2, 2]`):** Strict inequalities `node->val <= low || node->val >= high` properly reject equal keys.
- **Follow-up — In-Order Traversal approach:** A tree is a valid BST iff its in-order traversal is strictly increasing (`prevVal < curr->val`).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Visits each node at most once with $O(1)$ range validation. |
| **Space** | $O(h)$ | Recursion call stack bounded by tree height $h$. |

> **Interview Pattern:** Top-Down Inherited Constraint Bounds `(low, high)` using `long long` sentinels. Always enforce subtree-wide invariants rather than local parent-child checks.
