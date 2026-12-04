---
title: Binary Tree Postorder Traversal
order: 7
subsection: DFS Traversals and Properties
difficulty: Easy
leetcode: https://leetcode.com/problems/binary-tree-postorder-traversal/
tags: [dsa, cpp, trees, dfs, stack]
---

# LeetCode 145 — Binary Tree Postorder Traversal

**LeetCode:** [Binary Tree Postorder Traversal](https://leetcode.com/problems/binary-tree-postorder-traversal/)

## Problem

Given the `root` of a binary tree, return the **postorder traversal** (`Left -> Right -> Root`) of its nodes' values iteratively without recursion.

**Example:**
```text
Input:  root = [1, null, 2, 3]
Output: {3, 2, 1}
Explanation: Visit left subtree of 2 (3), then 2, then root 1.
```

---

## Optimal Approach: Reverse Modified-Preorder Stack (`Root -> Right -> Left` Reversed)

### 1. Core Intuition

Notice that `Left -> Right -> Root` is the exact reverse of `Root -> Right -> Left`:
1. Run iterative preorder pushing `left` first and `right` second so nodes are popped in `Root -> Right -> Left` order.
2. Collect popped values into `res` (effectively the second stack in the 2-stack postorder method) and call `std::reverse(res.begin(), res.end())` once at the end.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <stack>
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> postorderTraversal(TreeNode* root) {
        if (!root) return {};

        vector<int> res;
        stack<TreeNode*> st;
        st.push(root);

        while (!st.empty()) {
            TreeNode* curr = st.top();
            st.pop();

            res.push_back(curr->val);
            if (curr->left) st.push(curr->left);
            if (curr->right) st.push(curr->right);
        }

        reverse(res.begin(), res.end());
        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [1, null, 2, 3]`

1. Pop order (`Root -> Right -> Left`):
   - Pop `1` (`res = {1}`), push `2`.
   - Pop `2` (`res = {1, 2}`), push `3`.
   - Pop `3` (`res = {1, 2, 3}`).
2. `reverse(res.begin(), res.end())` produces `{3, 2, 1}`.

**Final Output:** `{3, 2, 1}`

### 4. Why This Works

Reversing `Root -> Right -> Left` flips both child order (`Right -> Left` becomes `Left -> Right`) and root placement (`Root` moves from front to back), yielding exact postorder without extra `lastVisited` state tracking.

### 5. Important Edge Cases

- **Empty tree (`root == nullptr`):** Guarded at the top, returning `{}`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single stack traversal plus linear `std::reverse`. |
| **Space** | $O(H)$ | Stack depth bounded by tree height $H$ (excluding output vector). |

> **Interview Pattern:** Reverse Mirrored Preorder (`push(left)`, `push(right)` + `reverse`). Cleanest bug-free iterative postorder implementation in interviews.
