---
title: Insert into a Binary Search Tree
order: 36
subsection: Updates and Recovery
difficulty: Medium
leetcode: https://leetcode.com/problems/insert-into-a-binary-search-tree/
tags: [dsa, cpp, trees, bst, iterative]
---

# LeetCode 701 — Insert into a Binary Search Tree

**LeetCode:** [Insert into a Binary Search Tree](https://leetcode.com/problems/insert-into-a-binary-search-tree/)

## Problem

You are given the `root` node of a Binary Search Tree (BST) and a `val` to insert into the tree. Return the root node of the BST after the insertion. It is guaranteed that `val` does **not** exist in the original BST.

**Example:**
```text
Input:  root = [4, 2, 7, 1, 3], val = 5
Output: [4, 2, 7, 1, 3, 5]
Explanation: 5 > 4 -> go right to 7 -> 5 < 7 -> attach 5 as left child of 7.
```

---

## Optimal Approach: $O(1)$-Space Iterative Leaf-Slot Attachment

### 1. Core Intuition

Every new key in a BST can always be inserted as a **new leaf** without restructuring existing nodes:
1. If `!root`, return `new TreeNode(val)`.
2. Walk `curr = root`:
   - If `val < curr->val`: if `!curr->left`, attach `curr->left = new TreeNode(val)` and break; else `curr = curr->left`.
   - Else (`val > curr->val`): if `!curr->right`, attach `curr->right = new TreeNode(val)` and break; else `curr = curr->right`.
3. Return `root`.

### 2. Optimal C++ Solution

```cpp
class Solution {
public:
    TreeNode* insertIntoBST(TreeNode* root, int val) {
        if (!root) return new TreeNode(val);

        TreeNode* curr = root;
        while (true) {
            if (val < curr->val) {
                if (!curr->left) {
                    curr->left = new TreeNode(val);
                    break;
                }
                curr = curr->left;
            } else {
                if (!curr->right) {
                    curr->right = new TreeNode(val);
                    break;
                }
                curr = curr->right;
            }
        }

        return root;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [4, 2, 7, 1, 3]`, `val = 5`

- `curr = 4`: `5 > 4` $\rightarrow$ `curr = 7`.
- `curr = 7`: `5 < 7` and `7->left == nullptr` $\rightarrow$ `7->left = new TreeNode(5)` $\rightarrow$ break.
- Return `root` (`4`).

**Final Output:** `[4, 2, 7, 1, 3, 5]`

### 4. Why This Works

Following the exact search path for `val` lands on the unique vacant child pointer whose ancestor bounds enclose `val`.

### 5. Important Edge Cases

- **Empty tree (`root == nullptr`):** Handled before the loop, returning `new TreeNode(val)`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(H)$ | Descends a single root-to-leaf path of length $\le H$. |
| **Space** | $O(1)$ | Auxiliary iterative pointer walk (excluding the newly allocated node). |

> **Interview Pattern:** Leaf-Slot BST Insertion. Walk down until the target child pointer is `nullptr`, attach the new node there, and return the unchanged `root`.
