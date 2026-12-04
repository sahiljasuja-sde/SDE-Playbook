---
title: Lowest Common Ancestor of a Binary Search Tree
order: 59
subsection: "Trees & Tries"
difficulty: Medium
leetcode: https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-search-tree/
tags: [dsa, cpp, faang-160, trees, bst]
---

# LeetCode 235 — Lowest Common Ancestor of a Binary Search Tree

**LeetCode:** [Lowest Common Ancestor of a Binary Search Tree](https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-search-tree/)

## Problem

Given a **binary search tree (BST)** and two nodes `p` and `q` in the BST, find the **lowest common ancestor (LCA)** node of `p` and `q`. A node is allowed to be a descendant of itself.

**Example:**
```text
Input:  root = [6, 2, 8, 0, 4, 7, 9, null, null, 3, 5], p = 2, q = 8
Output: 6
Explanation: Since 2 < 6 < 8, node 6 is the exact split point where p and q diverge into opposite subtrees.
```

---

## Optimal Approach: Iterative BST Split-Point Descent ($O(1)$ Space)

### 1. Core Intuition

In a BST with unique values, every ancestor shared by both `p` and `q` has both `p->val` and `q->val` lying on the **same side** of `curr->val`. The **first** node where `p` and `q` no longer go the same direction (either one is `< curr->val` and the other is `> curr->val`, or `curr` equals `p` or `q`) is guaranteed to be their LCA:
1. Start `TreeNode* curr = root`.
2. While `curr != nullptr`:
   - If `p->val < curr->val && q->val < curr->val`, both lie in the left subtree $\rightarrow$ `curr = curr->left`.
   - Else if `p->val > curr->val && q->val > curr->val`, both lie in the right subtree $\rightarrow$ `curr = curr->right`.
   - Else `curr` is the split point (or equals `p`/`q`) $\rightarrow$ return `curr`.

### 2. Optimal C++ Solution

```cpp
struct TreeNode {
    int val;
    TreeNode* left;
    TreeNode* right;
    TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
};

class Solution {
public:
    TreeNode* lowestCommonAncestor(TreeNode* root, TreeNode* p, TreeNode* q) {
        TreeNode* curr = root;

        while (curr != nullptr) {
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

- `curr = 6`: `2 < 6` and `4 < 6` $\rightarrow$ move left to `curr = 2`.
- `curr = 2`: `p->val (2) == curr->val (2)` (neither strictly both `<` nor both `>`) $\rightarrow$ returns node `2`.

**Final Output:** Node `2`

### 4. Why This Works

Unlike a general binary tree (LC 236), BST ordering tells us deterministically in $O(1)$ which branch contains `p` and `q`, eliminating backtracking and reducing auxiliary space from $O(h)$ to $O(1)$.

### 5. Important Edge Cases & Follow-Ups

- **One target is an ancestor of the other (`p = 2, q = 4`):** Handled automatically by the `else` branch without extra equality checks.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(h)$ | Descends at most one root-to-leaf path ($O(\log n)$ balanced, $O(n)$ skewed). |
| **Space** | $O(1)$ | Iterative pointer walk uses constant stack memory. |

> **Interview Pattern:** BST Divergence-Point Walk. Always exploit BST ordering to solve LCA iteratively in $O(h)$ time and $O(1)$ space instead of running general binary tree DFS.
