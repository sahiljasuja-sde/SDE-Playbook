---
title: Balanced Binary Tree
order: 56
subsection: "Trees & Tries"
difficulty: Easy
leetcode: https://leetcode.com/problems/balanced-binary-tree/
tags: [dsa, cpp, faang-160, trees, binary-tree, dfs]
---

# LeetCode 110 — Balanced Binary Tree

**LeetCode:** [Balanced Binary Tree](https://leetcode.com/problems/balanced-binary-tree/)

## Problem

Given a binary tree, determine if it is **height-balanced**—a binary tree in which the depth of the two subtrees of every node never differs by more than `1`.

**Example:**
```text
Input:  root = [3, 9, 20, null, null, 15, 7]
Output: true
Explanation: Every node's left and right subtree heights differ by at most 1.
```

---

## Optimal Approach: Bottom-Up Early-Abort Sentinel DFS

### 1. Core Intuition

A naive top-down check calls `height()` at every node, taking $O(n^2)$ time on skewed trees. Instead, compute height bottom-up and use **`-1` as an unbalanced sentinel** to short-circuit immediately upon detecting any violation:
1. `checkHeight(node)` returns `-1` if `node`'s subtree is unbalanced, or its true non-negative height otherwise.
2. Compute `int lh = checkHeight(node->left)`; if `lh == -1`, return `-1` immediately.
3. Compute `int rh = checkHeight(node->right)`; if `rh == -1`, return `-1` immediately.
4. If `abs(lh - rh) > 1`, return `-1`; otherwise return `1 + max(lh, rh)`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <cstdlib>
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
    int checkHeight(TreeNode* node) {
        if (node == nullptr) return 0;

        int lh = checkHeight(node->left);
        if (lh == -1) return -1;

        int rh = checkHeight(node->right);
        if (rh == -1) return -1;

        if (abs(lh - rh) > 1) return -1;
        return 1 + max(lh, rh);
    }

public:
    bool isBalanced(TreeNode* root) {
        return checkHeight(root) != -1;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [1, 2, 2, 3, 3, null, null, 4, 4]`

- Deepest `4` nodes return `1`; parent `3` returns `2`; sibling `3` returns `1`.
- At node `2`: `lh = 2`, `rh = 1`, `|2 - 1| = 1 <= 1` $\rightarrow$ returns `3`.
- At root `1`: `lh = 3`, `rh = 1`, `|3 - 1| = 2 > 1` $\rightarrow$ returns `-1`.
- `checkHeight(root) != -1` evaluates to `false`.

**Final Output:** `false`

### 4. Why This Works

Checking `if (lh == -1) return -1` before even descending into `node->right` prunes unvisited subtrees as soon as any imbalance is discovered, guaranteeing at most one visit per node.

### 5. Important Edge Cases & Follow-Ups

- **Empty tree (`root == nullptr`):** `checkHeight(nullptr)` returns `0 != -1` $\rightarrow$ `true`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Bottom-up DFS visits each node at most once with early termination. |
| **Space** | $O(h)$ | Recursion stack bounded by tree height $h$. |

> **Interview Pattern:** Sentinel-Encoded Post-Order DFS (`-1` = invalid state, `>= 0` = valid height). Avoids $O(n^2)$ top-down height recomputation.
