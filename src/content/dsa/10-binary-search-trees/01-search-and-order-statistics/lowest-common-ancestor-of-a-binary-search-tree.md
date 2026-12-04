---
title: Lowest Common Ancestor of a Binary Search Tree
order: 26
subsection: Search and Order Statistics
difficulty: Easy
leetcode: https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-search-tree/
tags: [dsa, cpp, trees, bst, iterative]
---

# LeetCode 235 — Lowest Common Ancestor of a Binary Search Tree

**LeetCode:** [Lowest Common Ancestor of a Binary Search Tree](https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-search-tree/)

## Problem

Given a **Binary Search Tree (BST)**, find the **lowest common ancestor (LCA)** of two given nodes `p` and `q` in the BST.

**Example:**
```text
Input:  root = [6, 2, 8, 0, 4, 7, 9, null, null, 3, 5], p = 2, q = 8
Output: 6
Explanation: 2 < 6 < 8, so 6 is the first node where p and q diverge.
```

---

## Optimal Approach: $O(1)$-Space Iterative BST Value-Split Walk

### 1. Core Intuition

Exploit the BST ordering invariant (`left < root < right`) starting at `curr = root`:
- If **both** `p->val < curr->val` and `q->val < curr->val`, both targets lie strictly in the left subtree $\rightarrow$ step `curr = curr->left`.
- If **both** `p->val > curr->val` and `q->val > curr->val`, both targets lie strictly in the right subtree $\rightarrow$ step `curr = curr->right`.
- Otherwise (`min(p->val, q->val) <= curr->val <= max(p->val, q->val)`), `curr` is the **exact split point** (or equals `p` or `q`)—return `curr`!

### 2. Optimal C++ Solution

```cpp
class Solution {
public:
    TreeNode* lowestCommonAncestor(TreeNode* root, TreeNode* p, TreeNode* q) {
        TreeNode* curr = root;

        while (curr) {
            if (p->val < curr->val && q->val < curr->val) {
                curr = curr->left;
            } else if (p->val > curr->val && q->val > curr->val) {
                curr = curr->right;
            } else {
                return curr;
            }
        }

        return nullptr;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [6, 2, 8, 0, 4, 7, 9, null, null, 3, 5]`, `p = 2`, `q = 4`

- `curr = 6`: `2 < 6 && 4 < 6` $\rightarrow$ `curr = 2`.
- `curr = 2`: `2 < 2` is false and `2 > 2` is false $\rightarrow$ `else` triggers $\rightarrow$ returns node `2`.

**Final Output:** Node `2`

### 4. Why This Works

Iterative single-pointer descent avoids inspecting the opposite subtree at every step, achieving $O(H)$ time and $O(1)$ space.

### 5. Important Edge Cases

- **`p->val > q->val`:** Works regardless of whether `p` or `q` has the smaller value because both branches require **both** values to lie on the same side of `curr`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(H)$ | Descends one level per iteration ($O(\log n)$ balanced BST, $O(n)$ skewed). |
| **Space** | $O(1)$ | Iterative pointer walk with zero recursion stack overhead. |

> **Interview Pattern:** BST Split-Value Descent (`both < curr` $\rightarrow$ left, `both > curr` $\rightarrow$ right, else return `curr`). Never run $O(n)$ full-tree LCA when BST value bounds let you prune half the tree at each step.
