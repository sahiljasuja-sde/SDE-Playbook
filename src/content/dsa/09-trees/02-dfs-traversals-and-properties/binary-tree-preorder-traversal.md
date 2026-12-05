---
title: Binary Tree Preorder Traversal
order: 5
subsection: DFS Traversals and Properties
difficulty: Easy
leetcode: https://leetcode.com/problems/binary-tree-preorder-traversal/
tags: [dsa, cpp, trees, dfs, stack]
---

# LeetCode 144 — Binary Tree Preorder Traversal

**LeetCode:** [Binary Tree Preorder Traversal](https://leetcode.com/problems/binary-tree-preorder-traversal/)

## Problem

Given the `root` of a binary tree, return the **preorder traversal** (`Root -> Left -> Right`) of its nodes' values iteratively without recursion.

**Example:**
```text
Input:  root = [1, null, 2, 3]
Output: {1, 2, 3}
Explanation: Visit root 1, skip null left, visit 2, then visit left child 3.
```

---

## Optimal Approach: Iterative Explicit Stack (Push Right, Then Left)

### 1. Core Intuition

Simulate the recursive call stack with an explicit `std::stack<TreeNode*>`:
1. Push `root` onto `st`.
2. Pop `curr`, record `curr->val`.
3. Because a stack is **LIFO** and we must process `left` **before** `right`, push `curr->right` first (if non-null) and `curr->left` second (if non-null).

### 2. Optimal C++ Solution

```cpp
#include <stack>
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> preorderTraversal(TreeNode* root) {
        if (!root) return {};

        vector<int> res;
        stack<TreeNode*> st;
        st.push(root);

        while (!st.empty()) {
            TreeNode* curr = st.top();
            st.pop();

            res.push_back(curr->val);
            if (curr->right) st.push(curr->right);
            if (curr->left) st.push(curr->left);
        }

        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [1, null, 2, 3]`

- **Init:** `st = [1]`.
- **Step 1:** Pop `1` (`res = {1}`), push `2` $\rightarrow$ `st = [2]`.
- **Step 2:** Pop `2` (`res = {1, 2}`), push `3` $\rightarrow$ `st = [3]`.
- **Step 3:** Pop `3` (`res = {1, 2, 3}`) $\rightarrow$ `st = []`.

**Final Output:** `{1, 2, 3}`

### 4. Why This Works

Pushing `right` before `left` places `left` directly on top of the stack so the entire left subtree unwinds before `right` is popped.

### 5. Important Edge Cases

- **Empty tree (`root == nullptr`):** Guarded before pushing onto `st`, preventing null dereferences.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Each node is pushed and popped once. |
| **Space** | $O(H)$ | Stack holds at most tree height $H$ ($O(\log n)$ balanced, $O(n)$ skewed). |

> **Interview Pattern:** Iterative Preorder Stack (`push(right)`, `push(left)`). Invert child push order on a LIFO stack to achieve `Root -> Left -> Right` visitation.
