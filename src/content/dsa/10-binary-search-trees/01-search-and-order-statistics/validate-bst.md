---
title: Validate Binary Search Tree
order: 33
subsection: Search and Order Statistics
difficulty: Medium
leetcode: https://leetcode.com/problems/validate-binary-search-tree/
tags: [dsa, cpp, trees, bst, dfs, recursion]
---

# LeetCode 98 — Validate Binary Search Tree

**LeetCode:** [Validate Binary Search Tree](https://leetcode.com/problems/validate-binary-search-tree/)

## Problem

Given the `root` of a binary tree, determine if it is a **valid Binary Search Tree (BST)**:
- The left subtree of a node contains only nodes with keys **strictly less** than the node's key.
- The right subtree of a node contains only nodes with keys **strictly greater** than the node's key.
- Both the left and right subtrees must also be binary search trees.

**Example:**
```text
Input:  root = [5, 1, 4, null, null, 3, 6]
Output: false
Explanation: Root is 5, but its right child is 4 (4 <= 5 violates the right-subtree BST invariant).
```

---

## Optimal Approach: Top-Down `(minVal, maxVal)` Range Constraint DFS

### 1. Core Intuition

**Classic Trap:** Comparing `node->val` only with `node->left->val` and `node->right->val` fails when a deep grandchild violates an ancestor's bound (e.g., `10 -> right: 15 -> left: 6`, where `6 < 15` locally but `6 < 10` globally!).

Pass an exclusive open interval `(minVal, maxVal)` down every recursive call using 64-bit `long long` bounds (`LLONG_MIN`, `LLONG_MAX`) so `INT_MIN` and `INT_MAX` node values are handled cleanly:
1. If `!node`, return `true`.
2. If `node->val <= minVal || node->val >= maxVal`, return `false`.
3. Recurse left with narrowed upper bound `(minVal, node->val)` and right with narrowed lower bound `(node->val, maxVal)`.

### 2. Optimal C++ Solution

```cpp
#include <climits>
using namespace std;

class Solution {
    bool validate(TreeNode* node, long long minVal, long long maxVal) {
        if (!node) return true;
        if (node->val <= minVal || node->val >= maxVal) return false;

        return validate(node->left, minVal, node->val) &&
               validate(node->right, node->val, maxVal);
    }

public:
    bool isValidBST(TreeNode* root) {
        return validate(root, LLONG_MIN, LLONG_MAX);
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [5, 1, 4, null, null, 3, 6]`

- `validate(5, -inf, +inf)`: `-inf < 5 < +inf` $\rightarrow$ valid.
  - Left: `validate(1, -inf, 5)` $\rightarrow$ valid.
  - Right: `validate(4, 5, +inf)` $\rightarrow$ `4 <= 5` fails $\rightarrow$ returns `false`.

**Final Output:** `false`

### 4. Why This Works

Every ancestor imposes a strict lower or upper bound depending on whether the current node lies in its right or left subtree; intersecting all ancestor constraints yields a single `(minVal, maxVal)` interval per node.

### 5. Important Edge Cases

- **Single node equal to `INT_MAX` (`[2147483647]`):** Using `LLONG_MIN` and `LLONG_MAX` avoids boundary collision with `INT_MIN`/`INT_MAX`.
- **Duplicate values (`[2, 2, 2]`):** Strict inequalities (`<=` and `>=`) properly reject equal keys.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Visits each node once in pre-order traversal. |
| **Space** | $O(H)$ | Recursion stack depth bounded by tree height $H$ ($O(\log n)$ balanced, $O(n)$ skewed). |

> **Interview Pattern:** Top-Down Range Narrowing (`(minVal, node->val)` & `(node->val, maxVal)`). Always use 64-bit `LLONG_MIN`/`LLONG_MAX` sentinels when node values span full 32-bit `int`.
