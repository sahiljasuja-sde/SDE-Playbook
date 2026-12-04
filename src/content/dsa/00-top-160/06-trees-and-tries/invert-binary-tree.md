---
title: Invert Binary Tree
order: 53
subsection: "Trees & Tries"
difficulty: Easy
leetcode: https://leetcode.com/problems/invert-binary-tree/
tags: [dsa, cpp, faang-160, trees, binary-tree, dfs, bfs]
---

# LeetCode 226 — Invert Binary Tree

**LeetCode:** [Invert Binary Tree](https://leetcode.com/problems/invert-binary-tree/)

## Problem

Given the `root` of a binary tree, invert the tree (mirror every node's left and right subtrees) and return its root.

**Example:**
```text
Input:  root = [4, 2, 7, 1, 3, 6, 9]
Output: [4, 7, 2, 9, 6, 3, 1]
Explanation: Every node swaps its left and right child pointers recursively.
```

---

## Optimal Approach: Pre-Order Recursive Subtree Swap

### 1. Core Intuition

A binary tree is mirrored if and only if the root's `left` and `right` child pointers are swapped and both subtrees are recursively mirrored:
1. **Base case:** If `root == nullptr`, return `nullptr`.
2. Swap `root->left` and `root->right` using `std::swap`.
3. Recursively call `invertTree(root->left)` and `invertTree(root->right)`.
4. Return `root`.

### 2. Optimal C++ Solution

```cpp
#include <utility>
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
public:
    TreeNode* invertTree(TreeNode* root) {
        if (root == nullptr) return nullptr;

        swap(root->left, root->right);
        invertTree(root->left);
        invertTree(root->right);

        return root;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [4, 2, 7, 1, 3, 6, 9]`

- At node `4`: swaps children `2` and `7` $\rightarrow$ left becomes `7`, right becomes `2`.
- At node `7`: swaps children `6` and `9` $\rightarrow$ left becomes `9`, right becomes `6`.
- At node `2`: swaps children `1` and `3` $\rightarrow$ left becomes `3`, right becomes `1`.
- Leaf nodes return immediately.

**Final Output:** `[4, 7, 2, 9, 6, 3, 1]`

### 4. Why This Works

Swapping child pointers at each node is a local operation independent of ancestor or descendant state, so both top-down (pre-order) and bottom-up (post-order) traversals produce the exact same mirrored tree.

### 5. Important Edge Cases & Follow-Ups

- **Empty tree (`root == nullptr`) or skewed tree:** Base case exits immediately; skewed chains use $O(n)$ recursion depth.
- **Follow-up — Iterative BFS/DFS:** Use a `queue<TreeNode*>` (or `stack<TreeNode*>`) to swap `curr->left` and `curr->right` iteratively and avoid call-stack overflow on deep skewed trees.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Visits each of the $n$ nodes once and performs an $O(1)$ pointer swap. |
| **Space** | $O(h)$ | Recursion stack depth equals tree height $h$ ($O(\log n)$ balanced, $O(n)$ skewed). |

> **Interview Pattern:** Top-Down Pointer Mirroring (`swap(root->left, root->right)`). Mention iterative queue/stack traversal when asked about very deep skewed trees.
