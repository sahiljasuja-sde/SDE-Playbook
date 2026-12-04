---
title: Construct Binary Tree from Preorder and Postorder Traversal
order: 45
subsection: Construction, Serialization, and Encodings
difficulty: Medium
leetcode: https://leetcode.com/problems/construct-binary-tree-from-preorder-and-postorder-traversal/
tags: [dsa, cpp, trees, divide-and-conquer, hash-map]
---

# LeetCode 889 — Construct Binary Tree from Preorder and Postorder Traversal

**LeetCode:** [Construct Binary Tree from Preorder and Postorder Traversal](https://leetcode.com/problems/construct-binary-tree-from-preorder-and-postorder-traversal/)

## Problem

Given two integer arrays, `preorder` and `postorder` where `preorder` is the preorder traversal of a binary tree of **distinct** values and `postorder` is the postorder traversal of the same tree, reconstruct and return **any** valid binary tree matching both traversals.

**Example:**
```text
Input:  preorder = {1, 2, 4, 5, 3, 6, 7}, postorder = {4, 5, 2, 6, 7, 3, 1}
Output: [1, 2, 3, 4, 5, 6, 7]
Explanation: preorder[1] = 2 is the left child's root; locating 2 at index 2 in postorder shows the left subtree has 3 nodes {4, 5, 2}.
```

---

## Optimal Approach: Left-Child Root Anchor in Postorder + `postIndex` HashMap

### 1. Core Intuition

When `preStart < preEnd` (so `root` has at least one child), treat `preorder[preStart + 1]` as the **root of the left subtree**:
1. Look up `int postLeftRoot = postIndex[preorder[preStart + 1]]` in $O(1)$.
2. Because postorder finishes a subtree at its own root, `postorder[postStart .. postLeftRoot]` is the **entire left subtree**, giving `int leftSize = postLeftRoot - postStart + 1`.
3. Recursively build:
   - `root->left = build(preStart + 1, preStart + leftSize, postStart, postLeftRoot)`
   - `root->right = build(preStart + leftSize + 1, preEnd, postLeftRoot + 1, postEnd - 1)`

### 2. Optimal C++ Solution

```cpp
#include <unordered_map>
#include <vector>
using namespace std;

class Solution {
    TreeNode* build(const vector<int>& preorder, int preStart, int preEnd,
                    int postStart, int postEnd,
                    const unordered_map<int, int>& postIndex) {
        if (preStart > preEnd) return nullptr;

        TreeNode* root = new TreeNode(preorder[preStart]);
        if (preStart == preEnd) return root;

        int leftRootVal = preorder[preStart + 1];
        int postLeftRoot = postIndex.at(leftRootVal);
        int leftSize = postLeftRoot - postStart + 1;

        root->left = build(preorder, preStart + 1, preStart + leftSize,
                           postStart, postLeftRoot, postIndex);
        root->right = build(preorder, preStart + leftSize + 1, preEnd,
                            postLeftRoot + 1, postEnd - 1, postIndex);
        return root;
    }

public:
    TreeNode* constructFromPrePost(vector<int>& preorder, vector<int>& postorder) {
        int n = static_cast<int>(postorder.size());
        unordered_map<int, int> postIndex;
        postIndex.reserve(n);
        for (int i = 0; i < n; ++i) {
            postIndex[postorder[i]] = i;
        }

        return build(preorder, 0, n - 1, 0, n - 1, postIndex);
    }
};
```

### 3. Detailed Dry Run

**Input:** `preorder = {1, 2, 4, 5, 3, 6, 7}`, `postorder = {4, 5, 2, 6, 7, 3, 1}`

- `root = 1` (`pre[0..6]`, `post[0..6]`).
- `leftRootVal = preorder[1] = 2` $\rightarrow$ `postIndex[2] = 2` $\rightarrow$ `leftSize = 2 - 0 + 1 = 3`.
- Left: `pre[1..3] = {2, 4, 5}`, `post[0..2] = {4, 5, 2}` $\rightarrow$ builds `[2, 4, 5]`.
- Right: `pre[4..6] = {3, 6, 7}`, `post[3..5] = {6, 7, 3}` $\rightarrow$ builds `[3, 6, 7]`.

**Final Output:** `[1, 2, 3, 4, 5, 6, 7]`

### 4. Why This Works

When a node has only one child, attaching that single child as `root->left` produces valid preorder and postorder sequences (since Preorder + Postorder cannot distinguish a single left child from a single right child, and any valid tree is accepted).

### 5. Important Edge Cases

- **Leaf node (`preStart == preEnd`):** Checked immediately before reading `preorder[preStart + 1]` so out-of-bounds indexing never occurs.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | $O(n)$ hash map build + $O(1)$ work per reconstructed node. |
| **Space** | $O(n)$ | `postIndex` hash map plus $O(H)$ recursion stack. |

> **Interview Pattern:** Left-Child Postorder Slice (`leftSize = postIndex[preorder[preStart + 1]] - postStart + 1`).
