---
title: Trim a Binary Search Tree
order: 71
subsection: Updates and Recovery
difficulty: Medium
leetcode: https://leetcode.com/problems/trim-a-binary-search-tree/
tags: [dsa, cpp, trees, bst, recursion]
---

# LeetCode 669 — Trim a Binary Search Tree

**LeetCode:** [Trim a Binary Search Tree](https://leetcode.com/problems/trim-a-binary-search-tree/)

## Problem Overview

Given the `root` of a Binary Search Tree and inclusive bounds `[low, high]`, prune all nodes whose values lie outside `[low, high]` while preserving the relative ancestor-descendant structure of all remaining nodes, returning the new root.

**Example:**
```text
Input:  root = [3, 0, 4, null, 2, null, null, 1], low = 1, high = 3
Output: [3, 2, null, 1]
Explanation: 0 < 1 is discarded along with its left subtree, while its right subtree [2, 1] is promoted as 3's left child.
```

---

## Optimal Approach: Recursive BST Bound Pruning

### 1. Core Intuition

Exploit the BST ordering property at every `root`:
1. If `!root`, return `nullptr`.
2. **Too small (`root->val < low`):** `root` and its **entire left subtree** are strictly `< low` and must be discarded; recursively trim and return `trimBST(root->right, low, high)`.
3. **Too large (`root->val > high`):** `root` and its **entire right subtree** are strictly `> high` and must be discarded; recursively trim and return `trimBST(root->left, low, high)`.
4. **In range (`low <= root->val <= high`):** Keep `root`, recursively attach `root->left = trimBST(root->left, low, high)` and `root->right = trimBST(root->right, low, high)`, and return `root`.

### 2. Optimal C++ Solution

```cpp
class Solution {
public:
    TreeNode* trimBST(TreeNode* root, int low, int high) {
        if (!root) return nullptr;

        if (root->val < low) {
            return trimBST(root->right, low, high);
        }
        if (root->val > high) {
            return trimBST(root->left, low, high);
        }

        root->left = trimBST(root->left, low, high);
        root->right = trimBST(root->right, low, high);
        return root;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [3, 0, 4, null, 2, null, null, 1]`, `low = 1, high = 3`

- `trimBST(3, 1, 3)`: `3` is in `[1, 3]`:
  - `3->left = trimBST(0, 1, 3)`: `0 < 1` $\rightarrow$ returns `trimBST(2, 1, 3)` $\rightarrow$ `[2, 1]`.
  - `3->right = trimBST(4, 1, 3)`: `4 > 3` $\rightarrow$ returns `trimBST(nullptr, 1, 3)` $\rightarrow$ `nullptr`.
- Returns `[3, 2, null, 1]`.

**Final Output:** `[3, 2, null, 1]`

### 4. Why This Works

Out-of-range subtrees are discarded in $O(1)$ pointer bypasses without traversing their interior nodes.

### 5. Important Edge Cases

- **All nodes outside `[low, high]`:** Recursively narrows down to leaf `nullptr` and returns `nullptr`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Visits each remaining or boundary node at most once. |
| **Space** | $O(H)$ | Recursion stack depth bounded by tree height $H$. |

> **Interview Pattern:** BST Subtree Replacement (`if (val < low) return trim(right); if (val > high) return trim(left);`).
