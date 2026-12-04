---
title: Binary Tree Inorder Traversal
order: 6
subsection: DFS Traversals and Properties
difficulty: Easy
leetcode: https://leetcode.com/problems/binary-tree-inorder-traversal/
tags: [dsa, cpp, trees, dfs, stack]
---

# LeetCode 94 — Binary Tree Inorder Traversal

**LeetCode:** [Binary Tree Inorder Traversal](https://leetcode.com/problems/binary-tree-inorder-traversal/)

## Problem

Given the `root` of a binary tree, return the **inorder traversal** (`Left -> Root -> Right`) of its nodes' values iteratively without recursion.

**Example:**
```text
Input:  root = [1, null, 2, 3]
Output: {1, 3, 2}
Explanation: Left of 1 is empty -> visit 1 -> go right to 2 -> go left to 3 -> visit 3 -> visit 2.
```

---

## Optimal Approach: Iterative Left-Spine Descent Stack

### 1. Core Intuition

Maintain a cursor `TreeNode* curr = root` and an explicit `stack<TreeNode*> st`:
1. **Drill left:** While `curr != nullptr`, push `curr` onto `st` and move `curr = curr->left`.
2. **Visit & pivot right:** When `curr` hits `nullptr`, pop `curr = st.top()`, append `curr->val` to `res`, and step `curr = curr->right` to traverse its right subtree.
3. Repeat while `curr != nullptr || !st.empty()`.

### 2. Optimal C++ Solution

```cpp
#include <stack>
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> inorderTraversal(TreeNode* root) {
        vector<int> res;
        stack<TreeNode*> st;
        TreeNode* curr = root;

        while (curr || !st.empty()) {
            while (curr) {
                st.push(curr);
                curr = curr->left;
            }

            curr = st.top();
            st.pop();
            res.push_back(curr->val);

            curr = curr->right;
        }

        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [1, null, 2, 3]`

- **Iter 1:** Push `1`, `curr = nullptr`; pop `1` (`res = {1}`), `curr = 2`.
- **Iter 2:** Push `2`, push `3`, `curr = nullptr`; pop `3` (`res = {1, 3}`), `curr = nullptr`.
- **Iter 3:** Inner while skipped; pop `2` (`res = {1, 3, 2}`), `curr = nullptr`.

**Final Output:** `{1, 3, 2}`

### 4. Why This Works

This exact `while (curr || !st.empty())` invariant doubles as the core state machine behind `BSTIterator` (LC 173), yielding nodes in sorted order for any Binary Search Tree.

### 5. Important Edge Cases

- **Empty tree (`root == nullptr`):** Loop condition is immediately false and returns `{}`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Every node is pushed and popped once. |
| **Space** | $O(H)$ | Stack stores the active root-to-node spine of length $\le H$. |

> **Interview Pattern:** Iterative Left-Spine Stack (`while (curr) push(curr), curr = curr->left`). Standard building block for iterative BST iterators and `k`-th smallest queries.
