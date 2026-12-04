---
title: Balanced Binary Tree
order: 11
subsection: DFS Traversals and Properties
difficulty: Easy
leetcode: https://leetcode.com/problems/balanced-binary-tree/
tags: [dsa, cpp, trees, dfs, recursion]
---

# LeetCode 110 — Balanced Binary Tree

**LeetCode:** [Balanced Binary Tree](https://leetcode.com/problems/balanced-binary-tree/)

## Problem

Given a binary tree, determine if it is **height-balanced**: a binary tree in which the left and right subtrees of **every node** differ in height by **no more than `1`**.

**Example:**
```text
Input:  root = [1, 2, 2, 3, 3, null, null, 4, 4]
Output: false
Explanation: Left subtree of root has height 3 while right subtree has height 1 (|3 - 1| = 2 > 1).
```

---

## Optimal Approach: Single-Pass Post-Order Height with `-1` Sentinel Early Exit

### 1. Core Intuition

A naive top-down check (`abs(height(left) - height(right)) <= 1 && isBalanced(left) && isBalanced(right)`) recomputes heights repeatedly in $O(n^2)$ time.

Instead, combine height computation and balance validation in a **single bottom-up DFS** using `-1` as an invalid-subtree sentinel:
- Return `0` for `nullptr`.
- Recursively compute `lh = checkHeight(node->left)` and `rh = checkHeight(node->right)`.
- If `lh == -1 || rh == -1 || abs(lh - rh) > 1`, propagate `-1` immediately upward!
- Otherwise return `1 + max(lh, rh)`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <cstdlib>
using namespace std;

class Solution {
    int checkHeight(TreeNode* node) {
        if (!node) return 0;

        int lh = checkHeight(node->left);
        if (lh == -1) return -1;

        int rh = checkHeight(node->right);
        if (rh == -1) return -1;

        if (abs(lh - rh) > 1) return -1;
        return 1 + max(lh, rh);
    }

public:
    bool isBalanced(TreeNode* root) {
        return checkHeight(root) != -1;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [3, 9, 20, null, null, 15, 7]`

- `checkHeight(9) = 1`.
- `checkHeight(15) = 1`, `checkHeight(7) = 1` $\rightarrow$ `checkHeight(20) = 1 + max(1, 1) = 2` (`|1 - 1| <= 1`).
- `checkHeight(3) = 1 + max(1, 2) = 3` (`|1 - 2| <= 1`).
- `3 != -1` $\rightarrow$ returns `true`.

### 4. Why This Works

Overloading the integer return value (`>= 0` for valid height, `-1` for imbalanced) avoids allocating `pair<bool, int>` objects and short-circuits unvisited sibling subtrees the instant an imbalance is found.

### 5. Important Edge Cases

- **Empty tree (`root == nullptr`):** `checkHeight(nullptr) = 0 != -1` $\rightarrow$ returns `true`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single post-order traversal; each node's height is computed once. |
| **Space** | $O(H)$ | Recursion stack depth bounded by tree height $H$. |

> **Interview Pattern:** Sentinel `-1` Bottom-Up Validation. Whenever a boolean tree predicate depends on subtree heights, return `-1` on violation and actual height otherwise to collapse $O(n^2)$ top-down recursion into $O(n)$.
