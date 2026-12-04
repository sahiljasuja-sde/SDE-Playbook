---
title: Construct Binary Tree from Preorder and Inorder Traversal
order: 65
subsection: "Trees & Tries"
difficulty: Medium
leetcode: https://leetcode.com/problems/construct-binary-tree-from-preorder-and-inorder-traversal/
tags: [dsa, cpp, faang-160, trees, binary-tree, divide-and-conquer, hash-map]
---

# LeetCode 105 — Construct Binary Tree from Preorder and Inorder Traversal

**LeetCode:** [Construct Binary Tree from Preorder and Inorder Traversal](https://leetcode.com/problems/construct-binary-tree-from-preorder-and-inorder-traversal/)

## Problem

Given two integer arrays `preorder` and `inorder` where `preorder` is the preorder traversal of a binary tree and `inorder` is the inorder traversal of the same tree (with **unique** values), construct and return the binary tree.

**Example:**
```text
Input:  preorder = {3, 9, 20, 15, 7}, inorder = {9, 3, 15, 20, 7}
Output: [3, 9, 20, null, null, 15, 7]
Explanation: preorder supplies roots sequentially while inorder splits left vs. right subtree ranges.
```

---

## Optimal Approach: Pre-Order Cursor + In-Order Hash Map Divide & Conquer

### 1. Core Intuition

- `preorder` visits `[Root | Left Subtree | Right Subtree]`—so advancing a shared index `preIdx` reads the root of every subtree in exact construction order.
- `inorder` visits `[Left Subtree | Root | Right Subtree]`—so locating `rootVal` at index `mid` in `inorder` partitions the active slice `[inLeft, inRight]` into left subtree `[inLeft, mid - 1]` and right subtree `[mid + 1, inRight]`.
- Precompute `unordered_map<int, int> inIndex` mapping each value to its `inorder` index so splitting takes $O(1)$ instead of $O(n)$.

### 2. Optimal C++ Solution

```cpp
#include <unordered_map>
#include <vector>
using namespace std;

struct TreeNode {
    int val;
    TreeNode* left;
    TreeNode* right;
    TreeNode() : val(0), left(nullptr), right(nullptr) {}
    TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
    TreeNode(int x, TreeNode* left, TreeNode* right) : val(x), left(left), right(right) {}
};

class Solution {
    unordered_map<int, int> inIndex;
    int preIdx = 0;

    TreeNode* build(const vector<int>& preorder, int inLeft, int inRight) {
        if (inLeft > inRight) return nullptr;

        int rootVal = preorder[preIdx++];
        TreeNode* root = new TreeNode(rootVal);

        int mid = inIndex[rootVal];
        root->left = build(preorder, inLeft, mid - 1);
        root->right = build(preorder, mid + 1, inRight);

        return root;
    }

public:
    TreeNode* buildTree(vector<int>& preorder, vector<int>& inorder) {
        int n = static_cast<int>(inorder.size());
        inIndex.clear();
        inIndex.reserve(n);
        for (int i = 0; i < n; ++i) {
            inIndex[inorder[i]] = i;
        }

        preIdx = 0;
        return build(preorder, 0, n - 1);
    }
};
```

### 3. Detailed Dry Run

**Input:** `preorder = {3, 9, 20, 15, 7}`, `inorder = {9, 3, 15, 20, 7}`

- `build(0, 4)`: `preIdx = 0` (`3`), `mid = 1`.
  - Left `build(0, 0)`: `preIdx = 1` (`9`), `mid = 0` $\rightarrow$ returns leaf `9`.
  - Right `build(2, 4)`: `preIdx = 2` (`20`), `mid = 3`.
    - Left `build(2, 2)`: `preIdx = 3` (`15`) $\rightarrow$ returns leaf `15`.
    - Right `build(4, 4)`: `preIdx = 4` (`7`) $\rightarrow$ returns leaf `7`.

**Final Output:** `[3, 9, 20, null, null, 15, 7]`

### 4. Why This Works

Building `root->left` **before** `root->right` mirrors `preorder`'s exact visitation sequence (`Root -> Left -> Right`), ensuring `preIdx` always points to the exact root of the next recursive subproblem.

### 5. Important Edge Cases & Follow-Ups

- **Skewed tree (`preorder = {1, 2, 3}, inorder = {3, 2, 1}`):** `mid + 1 > inRight` hits the `inLeft > inRight` base case cleanly for empty right subtrees.
- **Follow-up — Construct from Inorder + Postorder (LC 106):** Iterate `postIdx` backward from `n - 1` down to `0` and build `root->right` **before** `root->left`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Builds each of the $n$ nodes once with $O(1)$ `inIndex` hash lookups. |
| **Space** | $O(n)$ | Hash map stores $n$ entries plus $O(h)$ recursion stack frames. |

> **Interview Pattern:** Pre-Order Root Stream + In-Order Index Map Split. Always build `left` before `right` when consuming `preorder` left-to-right.
