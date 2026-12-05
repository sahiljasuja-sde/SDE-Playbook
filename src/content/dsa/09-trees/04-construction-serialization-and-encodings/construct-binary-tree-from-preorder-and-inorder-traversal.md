---
title: Construct Binary Tree from Preorder and Inorder Traversal
order: 41
subsection: Construction, Serialization, and Encodings
difficulty: Medium
leetcode: https://leetcode.com/problems/construct-binary-tree-from-preorder-and-inorder-traversal/
tags: [dsa, cpp, trees, divide-and-conquer, hash-map]
---

# LeetCode 105 — Construct Binary Tree from Preorder and Inorder Traversal

**LeetCode:** [Construct Binary Tree from Preorder and Inorder Traversal](https://leetcode.com/problems/construct-binary-tree-from-preorder-and-inorder-traversal/)

## Problem

Given two integer arrays `preorder` and `inorder` where `preorder` is the preorder traversal of a binary tree and `inorder` is the inorder traversal of the same tree (with unique node values), construct and return the binary tree.

**Example:**
```text
Input:  preorder = {3, 9, 20, 15, 7}, inorder = {9, 3, 15, 20, 7}
Output: [3, 9, 20, null, null, 15, 7]
Explanation: preorder[0] = 3 is root; 3 sits at index 1 in inorder, leaving 1 left node {9} and 3 right nodes {15, 20, 7}.
```

---

## Optimal Approach: Index-Range Divide & Conquer + `inorder` Value-to-Index HashMap

### 1. Core Intuition

- `preorder` (`Root | Left | Right`) always reveals the **subtree root** at `preorder[preStart]`.
- `inorder` (`Left | Root | Right`) splits nodes into left and right subtrees around `inRoot = inIndex[rootVal]`.
- Precompute `unordered_map<int, int> inIndex` so `inRoot` is found in $O(1)$:
  - Left subtree size: `int leftSize = inRoot - inStart`.
  - Left child builds from `pre: [preStart + 1, preStart + leftSize]`, `in: [inStart, inRoot - 1]`.
  - Right child builds from `pre: [preStart + leftSize + 1, preEnd]`, `in: [inRoot + 1, inEnd]`.

### 2. Optimal C++ Solution

```cpp
#include <unordered_map>
#include <vector>
using namespace std;

class Solution {
    TreeNode* build(const vector<int>& preorder, int preStart, int preEnd,
                    int inStart, int inEnd,
                    const unordered_map<int, int>& inIndex) {
        if (preStart > preEnd || inStart > inEnd) return nullptr;

        int rootVal = preorder[preStart];
        TreeNode* root = new TreeNode(rootVal);

        int inRoot = inIndex.at(rootVal);
        int leftSize = inRoot - inStart;

        root->left = build(preorder, preStart + 1, preStart + leftSize,
                           inStart, inRoot - 1, inIndex);
        root->right = build(preorder, preStart + leftSize + 1, preEnd,
                            inRoot + 1, inEnd, inIndex);
        return root;
    }

public:
    TreeNode* buildTree(vector<int>& preorder, vector<int>& inorder) {
        int n = static_cast<int>(inorder.size());
        unordered_map<int, int> inIndex;
        inIndex.reserve(n);
        for (int i = 0; i < n; ++i) {
            inIndex[inorder[i]] = i;
        }

        return build(preorder, 0, n - 1, 0, n - 1, inIndex);
    }
};
```

### 3. Detailed Dry Run

**Input:** `preorder = {3, 9, 20, 15, 7}`, `inorder = {9, 3, 15, 20, 7}`

- `root = 3` (`preStart = 0`), `inRoot = 1`, `leftSize = 1 - 0 = 1`.
- Left: `pre[1..1] = {9}`, `in[0..0] = {9}` $\rightarrow$ leaf `9`.
- Right: `pre[2..4] = {20, 15, 7}`, `in[2..4] = {15, 20, 7}`:
  - `root = 20`, `inRoot = 3`, `leftSize = 1` $\rightarrow$ left leaf `15`, right leaf `7`.

**Final Output:** `[3, 9, 20, null, null, 15, 7]`

### 4. Why This Works

Hashing `inorder` indices upfront drops root lookup from $O(n)$ linear scan to $O(1)$, preventing $O(n^2)$ degradation on skewed trees.

### 5. Important Edge Cases

- **Single-node tree (`{1}`, `{1}`):** `leftSize = 0`, both recursive calls hit `preStart > preEnd` and return `nullptr`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | $O(n)$ map construction + $O(1)$ work per node across $n$ recursive calls. |
| **Space** | $O(n)$ | `inIndex` hash map of size $n$ plus $O(H)$ recursion stack. |

> **Interview Pattern:** `leftSize = inRoot - inStart` Subarray Partitioning. Preorder locates the root; Inorder determines `leftSize` to slice both traversal arrays simultaneously.
