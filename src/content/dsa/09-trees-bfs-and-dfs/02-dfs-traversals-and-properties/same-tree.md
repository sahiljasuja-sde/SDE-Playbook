---
title: Same Tree
order: 13
subsection: DFS Traversals and Properties
difficulty: Easy
leetcode: https://leetcode.com/problems/same-tree/
tags: [dsa, cpp, trees, dfs, recursion]
---

# LeetCode 100 — Same Tree

**LeetCode:** [Same Tree](https://leetcode.com/problems/same-tree/)

## Problem

Given the roots of two binary trees `p` and `q`, write a function to check if they are **structurally identical** and the nodes have the **same value**.

**Example:**
```text
Input:  p = [1, 2, 3], q = [1, 2, 3]
Output: true
Explanation: Both trees match in structure and node values at every position.
```

---

## Optimal Approach: Synchronized Dual-Tree Pre-Order DFS

### 1. Core Intuition

Traverse both trees in lockstep:
1. If `!p && !q`, both branches terminated together $\rightarrow$ return `true`.
2. If `!p || !q || p->val != q->val`, a structural or value mismatch occurred $\rightarrow$ return `false`.
3. Recursively verify `isSameTree(p->left, q->left) && isSameTree(p->right, q->right)`.

### 2. Optimal C++ Solution

```cpp
class Solution {
public:
    bool isSameTree(TreeNode* p, TreeNode* q) {
        if (!p && !q) return true;
        if (!p || !q || p->val != q->val) return false;
        return isSameTree(p->left, q->left) && isSameTree(p->right, q->right);
    }
};
```

### 3. Detailed Dry Run

- `p = [1, 2], q = [1, null, 2]`:
  - Root `1 == 1` $\rightarrow$ recurse left `(2, nullptr)` $\rightarrow$ `!q` triggers $\rightarrow$ returns `false` immediately without inspecting right children.

### 4. Why This Works

Short-circuit `&&` evaluation halts traversal at the first differing node.

### 5. Important Edge Cases

- **Both trees empty (`nullptr, nullptr`):** First base case returns `true`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(\min(n_p, n_q))$ | Stops at the first mismatch or visits every node when identical. |
| **Space** | $O(\min(H_p, H_q))$ | Call stack depth bounded by the shallower tree's height. |

> **Interview Pattern:** Dual-Pointer Tree Lockstep (`if (!p && !q) return true; if (!p || !q) return false;`). Reusable subroutine for `Subtree of Another Tree` (LC 572).
