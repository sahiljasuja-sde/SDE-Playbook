---
title: Construct Binary Search Tree from Preorder Traversal
order: 44
subsection: Construction and Serialization
difficulty: Medium
leetcode: https://leetcode.com/problems/construct-binary-search-tree-from-preorder-traversal/
tags: [dsa, cpp, trees, bst, dfs, recursion]
---

# LeetCode 1008 — Construct Binary Search Tree from Preorder Traversal

**LeetCode:** [Construct Binary Search Tree from Preorder Traversal](https://leetcode.com/problems/construct-binary-search-tree-from-preorder-traversal/)

## Problem

Given an array of integers `preorder` representing the **preorder traversal** of a Binary Search Tree (with unique values), construct the tree and return its root.

**Example:**
```text
Input:  preorder = {8, 5, 1, 7, 10, 12}
Output: [8, 5, 10, 1, 7, null, 12]
Explanation: 8 is root; {5, 1, 7} are all < 8 (left subtree), and {10, 12} are > 8 (right subtree).
```

---

## Optimal Approach: Single-Pass $O(n)$ Upper-Bound Recursion

### 1. Core Intuition

Unlike a general binary tree, a BST's inorder traversal is implicitly known (`sort(preorder)`). Even better, we can construct the BST in **strictly $O(n)$ time without sorting** by passing an `upperBound` down the preorder stream using a shared index `int& idx`:
1. If `idx == preorder.size() || preorder[idx] > upperBound`, the next element does **not** belong in this subtree—return `nullptr`.
2. Consume `int val = preorder[idx++]` to create `TreeNode* root = new TreeNode(val)`.
3. All left-subtree descendants must be strictly less than `val` $\rightarrow$ `root->left = build(preorder, idx, val)`.
4. All right-subtree descendants must be strictly less than the ancestor's `upperBound` $\rightarrow$ `root->right = build(preorder, idx, upperBound)`.

### 2. Optimal C++ Solution

```cpp
#include <climits>
#include <vector>
using namespace std;

class Solution {
    TreeNode* build(const vector<int>& preorder, int& idx, int upperBound) {
        if (idx == static_cast<int>(preorder.size()) || preorder[idx] > upperBound) {
            return nullptr;
        }

        TreeNode* root = new TreeNode(preorder[idx++]);
        root->left = build(preorder, idx, root->val);
        root->right = build(preorder, idx, upperBound);
        return root;
    }

public:
    TreeNode* bstFromPreorder(vector<int>& preorder) {
        int idx = 0;
        return build(preorder, idx, INT_MAX);
    }
};
```

### 3. Detailed Dry Run

**Input:** `preorder = {8, 5, 1, 7, 10, 12}`

- `build(idx=0, bound=+inf)`: creates `8`:
  - `8->left = build(idx=1, bound=8)`: creates `5`:
    - `5->left = build(idx=2, bound=5)`: creates `1` (both children hit `7 > 1` and `7 > 5`, returning `nullptr`).
    - `5->right = build(idx=3, bound=8)`: creates `7` (`10 > 7` and `10 > 8` return `nullptr`).
  - `8->right = build(idx=4, bound=+inf)`: creates `10` $\rightarrow$ `10->right` creates `12`.

**Final Output:** `[8, 5, 10, 1, 7, null, 12]`

### 4. Why This Works

Because preorder visits the entire left subtree before any right-subtree node and every left descendant is `< root->val`, `upperBound` acts as an exact boundary stopping the left recursion at the first right-subtree element.

### 5. Important Edge Cases

- **Strictly increasing preorder (`{1, 2, 3}`):** Every `left` call immediately sees `preorder[idx] > root->val` and returns `nullptr`, building a right-skewed chain in $O(n)$.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | `idx` advances from `0` to `n` once; each element is inspected at most twice. |
| **Space** | $O(H)$ | Recursion stack depth bounded by tree height $H$. |

> **Interview Pattern:** Preorder Stream + Upper-Bound Gate (`if (preorder[idx] > upperBound) return nullptr`). Reconstructs a BST from preorder in linear $O(n)$ time with zero sorting or hash maps.
