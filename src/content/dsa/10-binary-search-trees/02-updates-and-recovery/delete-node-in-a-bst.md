---
title: Delete Node in a BST
order: 37
subsection: Updates and Recovery
difficulty: Medium
leetcode: https://leetcode.com/problems/delete-node-in-a-bst/
tags: [dsa, cpp, trees, bst, recursion]
---

# LeetCode 450 — Delete Node in a BST

**LeetCode:** [Delete Node in a BST](https://leetcode.com/problems/delete-node-in-a-bst/)

## Problem

Given a root node reference of a BST and a `key`, delete the node with the given `key` in the BST and return the (possibly updated) root node reference.

**Example:**
```text
Input:  root = [5, 3, 6, 2, 4, null, 7], key = 3
Output: [5, 4, 6, 2, null, null, 7]
Explanation: Node 3 has two children; replace its value with its inorder successor (4) and delete 4 from its right subtree.
```

---

## Optimal Approach: Recursive 3-Case BST Deletion with Inorder Successor Replacement

### 1. Core Intuition

Locate `key` recursively by comparing `key` with `root->val`. Once `root->val == key`, handle the **3 structural cases**:
1. **No left child (`!root->left`):** Bypass `root` by returning `root->right` (also handles leaf nodes where both children are `nullptr`).
2. **No right child (`!root->right`):** Bypass `root` by returning `root->left`.
3. **Two children:** Find `root`'s **inorder successor** `succ`—the leftmost node in `root->right` (the smallest key strictly greater than `root->val`). Copy `root->val = succ->val`, and recursively delete `succ->val` from `root->right` (`root->right = deleteNode(root->right, succ->val)`).

### 2. Optimal C++ Solution

```cpp
class Solution {
    TreeNode* findMin(TreeNode* node) {
        while (node->left) {
            node = node->left;
        }
        return node;
    }

public:
    TreeNode* deleteNode(TreeNode* root, int key) {
        if (!root) return nullptr;

        if (key < root->val) {
            root->left = deleteNode(root->left, key);
        } else if (key > root->val) {
            root->right = deleteNode(root->right, key);
        } else {
            if (!root->left) {
                TreeNode* rightChild = root->right;
                delete root;
                return rightChild;
            }
            if (!root->right) {
                TreeNode* leftChild = root->left;
                delete root;
                return leftChild;
            }

            TreeNode* succ = findMin(root->right);
            root->val = succ->val;
            root->right = deleteNode(root->right, succ->val);
        }

        return root;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [5, 3, 6, 2, 4, null, 7]`, `key = 3`

- `3 < 5` $\rightarrow$ `5->left = deleteNode(3, 3)`.
- At `3`: both children (`2` and `4`) exist $\rightarrow$ `succ = findMin(4) = 4`.
- Set `3->val = 4`, then call `4->right = deleteNode(4, 4)` which hits `!root->left` and returns `nullptr`.
- Returns updated root `5` (`[5, 4, 6, 2, null, null, 7]`).

### 4. Why This Works

The inorder successor `succ` is guaranteed to have **at most one child** (`succ->left == nullptr`), so the recursive deletion in `root->right` always reduces to Case 1 in $O(H)$ total steps.

### 5. Important Edge Cases

- **`key` not found in BST:** Base case `if (!root) return nullptr` unwinds cleanly without modifying the tree.
- **Deleting the `root` itself:** Returning the replacement pointer updates the root reference seamlessly.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(H)$ | Searches down to `key` and at most down to its inorder successor along one root-to-leaf path. |
| **Space** | $O(H)$ | Recursion stack depth bounded by tree height $H$. |

> **Interview Pattern:** Two-Child BST Deletion via Inorder Successor (`findMin(root->right)`). Replacing with the leftmost node of the right subtree preserves `left < succ < right` globally.
