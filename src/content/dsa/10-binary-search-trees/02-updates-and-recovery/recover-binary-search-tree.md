---
title: Recover Binary Search Tree
order: 40
subsection: Updates and Recovery
difficulty: Medium
leetcode: https://leetcode.com/problems/recover-binary-search-tree/
tags: [dsa, cpp, trees, bst, inorder, dfs]
---

# LeetCode 99 — Recover Binary Search Tree

**LeetCode:** [Recover Binary Search Tree](https://leetcode.com/problems/recover-binary-search-tree/)

## Problem

You are given the `root` of a Binary Search Tree (BST) where the values of **exactly two nodes** of the tree were swapped by mistake. Recover the tree without changing its structure.

**Example:**
```text
Input:  root = [3, 1, 4, null, null, 2]
Output: [2, 1, 4, null, null, 3]
Explanation: Inorder traversal is {1, 3, 2, 4}; swapping 3 and 2 restores {1, 2, 3, 4}.
```

---

## Optimal Approach: Inorder Inversion Detection (`first` & `second` Pointers)

### 1. Core Intuition

In a valid BST, the inorder sequence is strictly increasing (`prev->val < curr->val`). Swapping two nodes creates either **one** or **two** adjacent inversions where `prev->val > curr->val`:
- **Case 1 — Non-adjacent nodes swapped** (e.g., `{1, 5, 3, 4, 2, 6}`):
  - First inversion (`5 > 3`): `first` is the **larger** earlier node (`prev = 5`), `second = curr = 3`.
  - Second inversion (`4 > 2`): update `second = curr = 2` (the **smaller** later node), keeping `first = 5`.
- **Case 2 — Adjacent nodes swapped** (e.g., `{1, 3, 2, 4}`):
  - Only one inversion (`3 > 2`): `first = prev = 3`, `second = curr = 2`.

In **both** cases, `if (!first) first = prev; second = curr;` captures the exact pair to swap!

### 2. Optimal C++ Solution

```cpp
#include <utility>
using namespace std;

class Solution {
    TreeNode* prevNode = nullptr;
    TreeNode* first = nullptr;
    TreeNode* second = nullptr;

    void inorder(TreeNode* node) {
        if (!node) return;

        inorder(node->left);

        if (prevNode && prevNode->val > node->val) {
            if (!first) {
                first = prevNode;
            }
            second = node;
        }
        prevNode = node;

        inorder(node->right);
    }

public:
    void recoverTree(TreeNode* root) {
        prevNode = nullptr;
        first = nullptr;
        second = nullptr;

        inorder(root);
        if (first && second) {
            swap(first->val, second->val);
        }
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [3, 1, 4, null, null, 2]` (Inorder: `1 -> 3 -> 2 -> 4`)

- Visit `1`: `prevNode = 1`.
- Visit `3`: `1 < 3`, `prevNode = 3`.
- Visit `2`: `prevNode (3) > 2` $\rightarrow$ `first = 3`, `second = 2`, `prevNode = 2`.
- Visit `4`: `2 < 4`, `prevNode = 4`.
- Swap `first->val` (`3`) and `second->val` (`2`) $\rightarrow$ `[2, 1, 4, null, null, 3]`.

### 4. Why This Works

Swapping values (`swap(first->val, second->val)`) repairs the BST invariant in-place without rewiring parent/child pointers.

### 5. Important Edge Cases

- **Swapped nodes include `INT_MIN` (`[-2147483648, 2]`):** Comparing node pointers (`if (prevNode && prevNode->val > node->val)`) avoids dummy integer sentinels that could collide with `INT_MIN`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single inorder traversal of all $n$ nodes. |
| **Space** | $O(H)$ | Recursion stack depth bounded by tree height $H$ ($O(1)$ auxiliary space if implemented with Morris Inorder Traversal). |

> **Interview Pattern:** Two-Inversion Inorder Repair (`if (!first) first = prev; second = curr;`). Handles both adjacent (1 inversion) and separated (2 inversions) swapped elements uniformly.
