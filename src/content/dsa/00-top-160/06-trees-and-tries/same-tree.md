---
title: Same Tree
order: 57
subsection: "Trees & Tries"
difficulty: Easy
leetcode: https://leetcode.com/problems/same-tree/
tags: [dsa, cpp, faang-160, trees, binary-tree, dfs]
---

# LeetCode 100 — Same Tree

**LeetCode:** [Same Tree](https://leetcode.com/problems/same-tree/)

## Problem

Given the roots of two binary trees `p` and `q`, write a function to check if they are the **same** or not. Two binary trees are considered the same if they are structurally identical and the nodes have the same value.

**Example:**
```text
Input:  p = [1, 2, 3], q = [1, 2, 3]
Output: true
Explanation: Both trees share identical node values and left/right structure at every position.
```

---

## Optimal Approach: Lockstep Structural & Value Pre-Order DFS

### 1. Core Intuition

Traverse both trees `p` and `q` simultaneously in lockstep:
1. If both `p == nullptr` and `q == nullptr`, both branches ended identically $\rightarrow$ return `true`.
2. If only one pointer is `nullptr` or `p->val != q->val`, structure or data diverges $\rightarrow$ return `false`.
3. Recursively require `isSameTree(p->left, q->left) && isSameTree(p->right, q->right)`.

### 2. Optimal C++ Solution

```cpp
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
    bool isSameTree(TreeNode* p, TreeNode* q) {
        if (p == nullptr && q == nullptr) return true;
        if (p == nullptr || q == nullptr || p->val != q->val) return false;

        return isSameTree(p->left, q->left) && isSameTree(p->right, q->right);
    }
};
```

### 3. Detailed Dry Run

**Input:** `p = [1, 2]`, `q = [1, null, 2]`

- Root: `p->val (1) == q->val (1)` $\rightarrow$ recurse left and right.
- Left: `p->left (2)` vs `q->left (nullptr)` $\rightarrow$ one is `nullptr` $\rightarrow$ returns `false` immediately.

**Final Output:** `false`

### 4. Why This Works

Short-circuit `&&` stops recursion the instant the first structural or value discrepancy is encountered.

### 5. Important Edge Cases & Follow-Ups

- **Both trees empty (`p == nullptr, q == nullptr`):** Immediately returns `true`.
- **Follow-up — Symmetric Tree (LC 101):** Identical lockstep DFS comparing `isMirror(left->left, right->right) && isMirror(left->right, right->left)`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(\min(N, M))$ | Visits corresponding pairs until the first mismatch or smaller tree exhaustion. |
| **Space** | $O(\min(H_p, H_q))$ | Recursion depth bounded by the shallower tree's height. |

> **Interview Pattern:** Lockstep Dual-Tree Recursion (`!p && !q` true, `!p || !q || p->val != q->val` false). Core helper for Subtree of Another Tree (LC 572).
