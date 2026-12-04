---
title: Lowest Common Ancestor of a Binary Tree IV
order: 29
subsection: Paths and Ancestors
difficulty: Medium
leetcode: https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-tree-iv/
tags: [dsa, cpp, trees, dfs, lca, hash-set]
---

# LeetCode 1676 — Lowest Common Ancestor of a Binary Tree IV

**LeetCode:** [Lowest Common Ancestor of a Binary Tree IV](https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-tree-iv/)

## Problem

Given the `root` of a binary tree and an array of `TreeNode*` objects `nodes`, return the **lowest common ancestor (LCA)** of **all** the nodes in `nodes`. All nodes in `nodes` exist in the tree and are unique.

**Example:**
```text
Input:  root = [3, 5, 1, 6, 2, 0, 8, null, null, 7, 4], nodes = {4, 7}
Output: 2
Explanation: The lowest common ancestor of nodes 4 and 7 is node 2.
```

---

## Optimal Approach: Target `unordered_set` + Generalized Multi-Node Post-Order LCA

### 1. Core Intuition

Generalize classic 2-node LCA (LC 236) from `{p, q}` to an arbitrary set `targets` of $k$ nodes:
1. Insert all pointers in `nodes` into `unordered_set<TreeNode*> targets(nodes.begin(), nodes.end())`.
2. Run post-order DFS:
   - If `!root || targets.count(root)`, return `root` immediately (any remaining targets inside `root`'s subtree are automatically covered by `root`).
   - Recurse `left = dfs(root->left, targets)` and `right = dfs(root->right, targets)`.
   - If `left && right`, targets exist in **both** subtrees—return `root` as the new combined LCA!
   - Otherwise return `left ? left : right`.

### 2. Optimal C++ Solution

```cpp
#include <unordered_set>
#include <vector>
using namespace std;

class Solution {
    TreeNode* dfs(TreeNode* node, const unordered_set<TreeNode*>& targets) {
        if (!node || targets.count(node)) {
            return node;
        }

        TreeNode* left = dfs(node->left, targets);
        TreeNode* right = dfs(node->right, targets);

        if (left && right) {
            return node;
        }
        return left ? left : right;
    }

public:
    TreeNode* lowestCommonAncestor(TreeNode* root, vector<TreeNode*>& nodes) {
        unordered_set<TreeNode*> targets(nodes.begin(), nodes.end());
        return dfs(root, targets);
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [3, 5, 1, 6, 2, 0, 8, null, null, 7, 4]`, `nodes = {7, 6, 2, 4}`

- `targets = {7, 6, 2, 4}`.
- At `5`: `left = dfs(6)` hits `targets.count(6)` $\rightarrow$ returns `6`; `right = dfs(2)` hits `targets.count(2)` $\rightarrow$ returns `2` (short-circuiting `7` and `4` below it).
- Because both `left` and `right` are non-null at `5`, `dfs(5)` returns `5`.
- At `3`: `left = 5, right = nullptr` $\rightarrow$ returns `5`.

**Final Output:** Node `5`

### 4. Why This Works

Because `LCA(S_1 U S_2) = LCA(LCA(S_1), LCA(S_2))`, merging non-null left and right subtree LCAs inductively yields the exact LCA of all $k$ target nodes in a single pass.

### 5. Important Edge Cases

- **Single target node (`nodes = {7}`):** `dfs` returns node `7` itself (since a node is an ancestor of itself).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | $O(k)$ to build `targets` ($k \le n$) plus $O(n)$ single-pass DFS with $O(1)$ set lookups. |
| **Space** | $O(k + H)$ | `targets` set of size $k$ plus recursion stack depth $H$. |

> **Interview Pattern:** $K$-Node Set-Membership LCA (`if (!node || targets.count(node)) return node`). Replacing `node == p || node == q` with `targets.count(node)` generalizes binary LCA to any subset size seamlessly.
