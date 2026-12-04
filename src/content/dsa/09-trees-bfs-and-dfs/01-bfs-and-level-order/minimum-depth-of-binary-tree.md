---
title: Minimum Depth of Binary Tree
order: 10
subsection: BFS and Level Order
difficulty: Easy
leetcode: https://leetcode.com/problems/minimum-depth-of-binary-tree/
tags: [dsa, cpp, trees, dfs, bfs]
---

# LeetCode 111 — Minimum Depth of Binary Tree

**LeetCode:** [Minimum Depth of Binary Tree](https://leetcode.com/problems/minimum-depth-of-binary-tree/)

## Problem

Given a binary tree, find its **minimum depth**—the number of nodes along the shortest path from the root node down to the **nearest leaf node** (a node with no children).

**Example:**
```text
Input:  root = [2, null, 3, null, 4, null, 5, null, 6]
Output: 5
Explanation: Node 2 is NOT a leaf because it has a right child; the only leaf is 6 at depth 5.
```

---

## Optimal Approach: Leaf-Aware Post-Order DFS (Handling Single-Child Nodes)

### 1. Core Intuition

**Classic Trap:** Blindly writing `1 + min(minDepth(left), minDepth(right))` fails on a node with one null child and one non-null child, because the null branch returns `0` even though the current node is **not a leaf**!

Handle missing single children explicitly:
- If `!root->left`, you **must** descend right: `1 + minDepth(root->right)`.
- If `!root->right`, you **must** descend left: `1 + minDepth(root->left)`.
- Only when **both** children exist take `1 + min(minDepth(root->left), minDepth(root->right))`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
using namespace std;

class Solution {
public:
    int minDepth(TreeNode* root) {
        if (!root) return 0;
        if (!root->left) return 1 + minDepth(root->right);
        if (!root->right) return 1 + minDepth(root->left);
        return 1 + min(minDepth(root->left), minDepth(root->right));
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [3, 9, 20, null, null, 15, 7]`

- `minDepth(9)`: both children null $\rightarrow$ `1 + min(0, 0) = 1`.
- `minDepth(20)`: `1 + min(minDepth(15), minDepth(7)) = 1 + min(1, 1) = 2`.
- `minDepth(3)`: `1 + min(1, 2) = 2`.

**Final Output:** `2`

### 4. Why This Works

Forcing single-child nodes to recurse down their non-null child ensures paths only terminate at genuine leaf nodes (`!node->left && !node->right`). *(Note: Level-order BFS can also terminate early at the first encountered leaf.)*

### 5. Important Edge Cases

- **Right-skewed stick (`[2, null, 3, null, 4]`):** `!root->left` forces descent down `right`, returning `3` instead of `1`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Visits each node at most once. |
| **Space** | $O(H)$ | Recursion stack depth bounded by tree height $H$. |

> **Interview Pattern:** Single-Child Null Guard on Leaf Path Problems. Never apply `min` across a `nullptr` child when a path must end at an actual leaf.
