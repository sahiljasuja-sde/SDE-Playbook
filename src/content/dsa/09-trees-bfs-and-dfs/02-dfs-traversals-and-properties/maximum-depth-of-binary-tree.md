---
title: Maximum Depth of Binary Tree
order: 9
subsection: DFS Traversals and Properties
difficulty: Easy
leetcode: https://leetcode.com/problems/maximum-depth-of-binary-tree/
tags: [dsa, cpp, trees, dfs, recursion]
---

# LeetCode 104 — Maximum Depth of Binary Tree

**LeetCode:** [Maximum Depth of Binary Tree](https://leetcode.com/problems/maximum-depth-of-binary-tree/)

## Problem

Given the `root` of a binary tree, return its **maximum depth**—the number of nodes along the longest path from the root node down to the farthest leaf node.

**Example:**
```text
Input:  root = [3, 9, 20, null, null, 15, 7]
Output: 3
Explanation: Longest path is 3 -> 20 -> 15 (or 7), containing 3 nodes.
```

---

## Optimal Approach: Post-Order Bottom-Up Height Recursion

### 1. Core Intuition

Define the recurrence bottom-up:
- **Base case:** An empty subtree (`!root`) contributes `0` nodes.
- **Recursive contract:** A non-null node adds `1` (itself) to the taller of its left and right subtrees:
  $$\text{height}(\text{node}) = 1 + \max(\text{height}(\text{node}\rightarrow\text{left}), \text{height}(\text{node}\rightarrow\text{right}))$$

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
using namespace std;

class Solution {
public:
    int maxDepth(TreeNode* root) {
        if (!root) return 0;
        return 1 + max(maxDepth(root->left), maxDepth(root->right));
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [3, 9, 20, null, null, 15, 7]`

- `maxDepth(9) = 1 + max(0, 0) = 1`
- `maxDepth(15) = 1`, `maxDepth(7) = 1`
- `maxDepth(20) = 1 + max(1, 1) = 2`
- `maxDepth(3) = 1 + max(1, 2) = 3`

**Final Output:** `3`

### 4. Why This Works

Post-order DFS evaluates both child heights before computing the parent's height, visiting every node once in $O(n)$ time.

### 5. Important Edge Cases

- **Empty tree (`root == nullptr`):** Returns `0`.
- **Skewed tree of $n$ nodes:** Returns `n` with $O(n)$ recursion stack depth.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Visits each of the $n$ nodes once. |
| **Space** | $O(H)$ | Recursion stack depth equals tree height $H$ ($O(\log n)$ balanced, $O(n)$ skewed). |

> **Interview Pattern:** Bottom-Up Subtree Height (`1 + max(lh, rh)`). Foundational building block for balanced-tree checks, diameter, and LCA depth alignment.
