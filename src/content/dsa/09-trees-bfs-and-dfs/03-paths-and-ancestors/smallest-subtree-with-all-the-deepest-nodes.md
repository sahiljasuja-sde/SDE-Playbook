---
title: Smallest Subtree with all the Deepest Nodes
order: 24
subsection: Paths and Ancestors
difficulty: Medium
leetcode: https://leetcode.com/problems/smallest-subtree-with-all-the-deepest-nodes/
tags: [dsa, cpp, trees, dfs, lca]
---

# LeetCode 865 — Smallest Subtree with all the Deepest Nodes

**LeetCode:** [Smallest Subtree with all the Deepest Nodes](https://leetcode.com/problems/smallest-subtree-with-all-the-deepest-nodes/)

## Problem

Given the `root` of a binary tree, the depth of each node is the shortest distance to the root. Return the **smallest subtree** such that it contains **all the deepest nodes** in the original tree.

**Example:**
```text
Input:  root = [3, 5, 1, 6, 2, 0, 8, null, null, 7, 4]
Output: [2, 7, 4]
Explanation: Deepest nodes are 7 and 4 (depth 3); their lowest common ancestor is node 2.
```

---

## Optimal Approach: Single-Pass Post-Order `{subtreeHeight, lcaCandidate}` DFS

### 1. Core Intuition

Have each subtree return `{maxHeight, candidateNode}` bottom-up:
1. **Base case (`!node`):** Return `{0, nullptr}`.
2. Recurse `L = dfs(node->left)` and `R = dfs(node->right)`.
3. **Compare subtree depths:**
   - If `L.first > R.first`: all deepest nodes live strictly inside `node->left`, so propagate `{L.first + 1, L.second}`.
   - If `R.first > L.first`: all deepest nodes live strictly inside `node->right`, so propagate `{R.first + 1, R.second}`.
   - If `L.first == R.first`: deepest nodes exist in **both** subtrees (or `node` itself is a deepest leaf when `0 == 0`), making `node` their lowest common ancestor—return `{L.first + 1, node}`!

### 2. Optimal C++ Solution

```cpp
#include <utility>
using namespace std;

class Solution {
    pair<int, TreeNode*> dfs(TreeNode* node) {
        if (!node) return {0, nullptr};

        auto [leftDepth, leftNode] = dfs(node->left);
        auto [rightDepth, rightNode] = dfs(node->right);

        if (leftDepth > rightDepth) {
            return {leftDepth + 1, leftNode};
        }
        if (rightDepth > leftDepth) {
            return {rightDepth + 1, rightNode};
        }
        return {leftDepth + 1, node};
    }

public:
    TreeNode* subtreeWithAllDeepest(TreeNode* root) {
        return dfs(root).second;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [3, 5, 1, 6, 2, 0, 8, null, null, 7, 4]`

- `dfs(7) = {1, 7}`, `dfs(4) = {1, 4}` $\rightarrow$ at `2`, `1 == 1` $\rightarrow$ `dfs(2) = {2, 2}`.
- `dfs(6) = {1, 6}` $\rightarrow$ at `5`, `leftDepth (1) < rightDepth (2)` $\rightarrow$ `dfs(5) = {3, 2}`.
- `dfs(0) = {1, 0}`, `dfs(8) = {1, 8}` $\rightarrow$ `dfs(1) = {2, 1}`.
- At `3`, `leftDepth (3) > rightDepth (2)` $\rightarrow$ `dfs(3) = {4, 2}`.

**Final Output:** Node `2` (`[2, 7, 4]`)

### 4. Why This Works

Unifies height calculation and LCA convergence into a single post-order traversal without needing a prior pass to measure global max depth.

### 5. Important Edge Cases

- **Unique single deepest leaf (`[1, 2, 3, 4]`):** Node `4` returns `{1, 4}`, and every ancestor sees `leftDepth > rightDepth`, returning node `4` itself.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Visits each node once in a single post-order pass. |
| **Space** | $O(H)$ | Recursion stack depth bounded by tree height $H$. |

> **Interview Pattern:** Bottom-Up `{depth, candidate}` Tuple Return. Whenever left and right depths tie, the current node becomes the new LCA of all deepest leaves.
