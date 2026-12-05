---
title: Diameter of Binary Tree
order: 12
subsection: DFS Traversals and Properties
difficulty: Easy
leetcode: https://leetcode.com/problems/diameter-of-binary-tree/
tags: [dsa, cpp, trees, dfs, tree-dp]
---

# LeetCode 543 — Diameter of Binary Tree

**LeetCode:** [Diameter of Binary Tree](https://leetcode.com/problems/diameter-of-binary-tree/)

## Problem

Given the `root` of a binary tree, return the length of the **diameter** of the tree—the length (number of **edges**) of the longest path between any two nodes in the tree. This path may or may not pass through the `root`.

**Example:**
```text
Input:  root = [1, 2, 3, 4, 5]
Output: 3
Explanation: Longest path is 4 -> 2 -> 1 -> 3 (or 5 -> 2 -> 1 -> 3), which has 3 edges.
```

---

## Optimal Approach: Post-Order Height DFS Updating Global `maxDiameter`

### 1. Core Intuition

Every simple path in a tree has a **unique highest node** (its lowest common ancestor `node`) where the path bends from the left subtree into the right subtree:
- The longest downward path from `node` into its left subtree has `lh = height(node->left)` edges.
- The longest downward path from `node` into its right subtree has `rh = height(node->right)` edges.
- Therefore, the longest path **bending at `node`** has length `lh + rh` edges!
- Update `maxDiameter = max(maxDiameter, lh + rh)` at every node while returning `1 + max(lh, rh)` to its parent.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
using namespace std;

class Solution {
    int maxDiameter = 0;

    int height(TreeNode* node) {
        if (!node) return 0;

        int lh = height(node->left);
        int rh = height(node->right);

        maxDiameter = max(maxDiameter, lh + rh);
        return 1 + max(lh, rh);
    }

public:
    int diameterOfBinaryTree(TreeNode* root) {
        maxDiameter = 0;
        height(root);
        return maxDiameter;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [1, 2, 3, 4, 5]`

- `height(4) = 1`, `height(5) = 1`.
- At node `2`: `lh = 1, rh = 1` $\rightarrow$ `maxDiameter = max(0, 2) = 2`, returns `2`.
- `height(3) = 1`.
- At node `1`: `lh = 2, rh = 1` $\rightarrow$ `maxDiameter = max(2, 3) = 3`, returns `3`.

**Final Output:** `3`

### 4. Why This Works

Separating the **return value** (`1 + max(lh, rh)`, single-branch extension to parent) from the **side-effect candidate** (`lh + rh`, closed two-branch path through `node`) finds the global optimum in one pass.

### 5. Important Edge Cases

- **Single-node tree (`[1]`):** `lh = 0, rh = 0` $\rightarrow$ `maxDiameter = 0` (0 edges).
- **Diameter does not pass through `root`:** E.g., deep left subtree with no right child of `root`; `maxDiameter` is captured at the internal fork node.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Visits each node once. |
| **Space** | $O(H)$ | Recursion stack depth bounded by tree height $H$. |

> **Interview Pattern:** Two-Arm Subtree Join (`ans = max(ans, L + R)` while returning `1 + max(L, R)`). Same pattern powers Binary Tree Maximum Path Sum (LC 124).
