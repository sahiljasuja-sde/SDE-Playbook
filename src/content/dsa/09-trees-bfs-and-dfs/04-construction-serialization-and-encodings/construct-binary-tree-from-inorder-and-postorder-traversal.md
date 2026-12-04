---
title: Construct Binary Tree from Inorder and Postorder Traversal
order: 42
subsection: Construction, Serialization, and Encodings
difficulty: Medium
leetcode: https://leetcode.com/problems/construct-binary-tree-from-inorder-and-postorder-traversal/
tags: [dsa, cpp, trees, divide-and-conquer, hash-map]
---

# LeetCode 106 — Construct Binary Tree from Inorder and Postorder Traversal

**LeetCode:** [Construct Binary Tree from Inorder and Postorder Traversal](https://leetcode.com/problems/construct-binary-tree-from-inorder-and-postorder-traversal/)

## Problem

Given two integer arrays `inorder` and `postorder` where `inorder` is the inorder traversal of a binary tree and `postorder` is the postorder traversal of the same tree (with unique values), construct and return the binary tree.

**Example:**
```text
Input:  inorder = {9, 3, 15, 20, 7}, postorder = {9, 15, 7, 20, 3}
Output: [3, 9, 20, null, null, 15, 7]
Explanation: postorder[last] = 3 is root; left subtree has 1 node {9} and right subtree has 3 nodes {15, 7, 20}.
```

---

## Optimal Approach: Postorder Tail Root + Inorder `leftSize` Partitioning

### 1. Core Intuition

- `postorder` (`Left | Right | Root`) places the **subtree root** at the **end** of its slice: `postorder[postEnd]`.
- Look up `inRoot = inIndex[rootVal]` in $O(1)$, giving `leftSize = inRoot - inStart`:
  - Left child: `in: [inStart, inRoot - 1]`, `post: [postStart, postStart + leftSize - 1]`.
  - Right child: `in: [inRoot + 1, inEnd]`, `post: [postStart + leftSize, postEnd - 1]`.

### 2. Optimal C++ Solution

```cpp
#include <unordered_map>
#include <vector>
using namespace std;

class Solution {
    TreeNode* build(const vector<int>& postorder, int postStart, int postEnd,
                    int inStart, int inEnd,
                    const unordered_map<int, int>& inIndex) {
        if (postStart > postEnd || inStart > inEnd) return nullptr;

        int rootVal = postorder[postEnd];
        TreeNode* root = new TreeNode(rootVal);

        int inRoot = inIndex.at(rootVal);
        int leftSize = inRoot - inStart;

        root->left = build(postorder, postStart, postStart + leftSize - 1,
                           inStart, inRoot - 1, inIndex);
        root->right = build(postorder, postStart + leftSize, postEnd - 1,
                            inRoot + 1, inEnd, inIndex);
        return root;
    }

public:
    TreeNode* buildTree(vector<int>& inorder, vector<int>& postorder) {
        int n = static_cast<int>(inorder.size());
        unordered_map<int, int> inIndex;
        inIndex.reserve(n);
        for (int i = 0; i < n; ++i) {
            inIndex[inorder[i]] = i;
        }

        return build(postorder, 0, n - 1, 0, n - 1, inIndex);
    }
};
```

### 3. Detailed Dry Run

**Input:** `inorder = {9, 3, 15, 20, 7}`, `postorder = {9, 15, 7, 20, 3}`

- `root = postorder[4] = 3`, `inRoot = 1`, `leftSize = 1`.
- Left: `post[0..0] = {9}`, `in[0..0] = {9}` $\rightarrow$ leaf `9`.
- Right: `post[1..3] = {15, 7, 20}`, `in[2..4] = {15, 20, 7}`:
  - `root = postorder[3] = 20`, `inRoot = 3`, `leftSize = 1` $\rightarrow$ left leaf `15`, right leaf `7`.

**Final Output:** `[3, 9, 20, null, null, 15, 7]`

### 4. Why This Works

Because postorder places `Left` first, `Right` second, and `Root` last, the first `leftSize` elements starting at `postStart` belong exclusively to the left subtree, and the remaining elements up to `postEnd - 1` belong to the right subtree.

### 5. Important Edge Cases

- **Left-skewed tree (`inorder = {3, 2, 1}`, `postorder = {3, 2, 1}`):** `leftSize` equals `inEnd - inStart`, and `postStart + leftSize > postEnd - 1` cleanly yields `nullptr` for every right child.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | $O(n)$ hash map build + $O(1)$ work per reconstructed node. |
| **Space** | $O(n)$ | `inIndex` hash map plus $O(H)$ call stack. |

> **Interview Pattern:** Postorder Tail-Anchor Partitioning (`[postStart, postStart + leftSize - 1]` and `[postStart + leftSize, postEnd - 1]`).
