---
title: Lowest Common Ancestor of Deepest Leaves
order: 30
subsection: Paths and Ancestors
difficulty: Medium
leetcode: https://leetcode.com/problems/lowest-common-ancestor-of-deepest-leaves/
tags: [dsa, cpp, trees, dfs, lca]
---

# LeetCode 1123 — Lowest Common Ancestor of Deepest Leaves

**LeetCode:** [Lowest Common Ancestor of Deepest Leaves](https://leetcode.com/problems/lowest-common-ancestor-of-deepest-leaves/)

## Problem

Given the `root` of a binary tree, return the **lowest common ancestor of its deepest leaves** (identical problem formulation to LC 865).

**Example:**
```text
Input:  root = [3, 5, 1, 6, 2, 0, 8, null, null, 7, 4]
Output: [2, 7, 4]
Explanation: The deepest leaves are 7 and 4 at depth 3, whose LCA is node 2.
```

---

## Optimal Approach: Bottom-Up `{subtreeHeight, lcaNode}` Post-Order DFS

### 1. Core Intuition

Propagate a pair `{height, lca}` upward from leaves to `root`:
- If `left.first > right.first`, the deepest leaves exist solely in the left subtree $\rightarrow$ return `{left.first + 1, left.second}`.
- If `right.first > left.first`, the deepest leaves exist solely in the right subtree $\rightarrow$ return `{right.first + 1, right.second}`.
- If `left.first == right.first`, both subtrees reach the exact same maximum depth, so the current `node` is the lowest common ancestor uniting all deepest leaves in its subtree $\rightarrow$ return `{left.first + 1, node}`.

### 2. Optimal C++ Solution

```cpp
#include <utility>
using namespace std;

class Solution {
    pair<int, TreeNode*> dfs(TreeNode* node) {
        if (!node) return {0, nullptr};

        auto [lh, lcaLeft] = dfs(node->left);
        auto [rh, lcaRight] = dfs(node->right);

        if (lh > rh) return {lh + 1, lcaLeft};
        if (rh > lh) return {rh + 1, lcaRight};
        return {lh + 1, node};
    }

public:
    TreeNode* lcaDeepestLeaves(TreeNode* root) {
        return dfs(root).second;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [1, 2, 3]`

- `dfs(2) = {1, 2}`, `dfs(3) = {1, 3}`.
- At `1`: `lh == rh == 1` $\rightarrow$ returns `{2, 1}`.

**Final Output:** Node `1`

### 4. Why This Works

Any ancestor above a height tie sees an unbalanced comparison (`lh > rh` or `rh > lh`) and forwards the winning deeper subtree's LCA untouched.

### 5. Important Edge Cases

- **Single-node tree (`[1]`):** `lh = 0, rh = 0` tie $\rightarrow$ returns node `1`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Visits each node once. |
| **Space** | $O(H)$ | Recursion stack depth bounded by tree height $H$. |

> **Interview Pattern:** Height-Tie Convergence (`lh == rh ? node : deeperChildLCA`).
