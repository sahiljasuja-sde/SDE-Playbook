---
title: Sum Root to Leaf Numbers
order: 20
subsection: Paths and Ancestors
difficulty: Medium
leetcode: https://leetcode.com/problems/sum-root-to-leaf-numbers/
tags: [dsa, cpp, trees, dfs, recursion]
---

# LeetCode 129 — Sum Root to Leaf Numbers

**LeetCode:** [Sum Root to Leaf Numbers](https://leetcode.com/problems/sum-root-to-leaf-numbers/)

## Problem

You are given the `root` of a binary tree containing digits from `0` to `9` only. Each root-to-leaf path represents a number (e.g., `1 -> 2 -> 3` represents `123`). Return the **total sum of all root-to-leaf numbers**.

**Example:**
```text
Input:  root = [4, 9, 0, 5, 1]
Output: 1026
Explanation: Paths represent 495, 491, and 40; 495 + 491 + 40 = 1026.
```

---

## Optimal Approach: Top-Down Base-10 Prefix Accumulation DFS

### 1. Core Intuition

Pass the base-10 integer formed so far (`currSum`) down the tree:
1. If `!node`, return `0`.
2. Append the current digit: `currSum = currSum * 10 + node->val`.
3. If `node` is a leaf (`!node->left && !node->right`), return `currSum`.
4. Otherwise return `dfs(node->left, currSum) + dfs(node->right, currSum)`.

### 2. Optimal C++ Solution

```cpp
class Solution {
    int dfs(TreeNode* node, int currSum) {
        if (!node) return 0;

        currSum = currSum * 10 + node->val;
        if (!node->left && !node->right) {
            return currSum;
        }

        return dfs(node->left, currSum) + dfs(node->right, currSum);
    }

public:
    int sumNumbers(TreeNode* root) {
        return dfs(root, 0);
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [4, 9, 0, 5, 1]`

- `dfs(4, 0)` $\rightarrow$ `currSum = 4`:
  - Left: `dfs(9, 4)` $\rightarrow$ `currSum = 49`:
    - Left: `dfs(5, 49)` $\rightarrow$ leaf returns `495`.
    - Right: `dfs(1, 49)` $\rightarrow$ leaf returns `491`.
    - Returns `495 + 491 = 986`.
  - Right: `dfs(0, 4)` $\rightarrow$ `currSum = 40`, leaf returns `40`.
- Total: `986 + 40 = 1026`.

**Final Output:** `1026`

### 4. Why This Works

Horner's rule (`currSum * 10 + digit`) builds every root-to-leaf number incrementally in $O(1)$ per edge without string allocations.

### 5. Important Edge Cases

- **Leading zero digit at root (`[0, 1]`):** `0 * 10 + 1 = 1` evaluates cleanly without edge-case handling.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Visits each node once. |
| **Space** | $O(H)$ | Recursion stack depth bounded by tree height $H$. |

> **Interview Pattern:** Top-Down State Accumulation (`state = state * 10 + node->val`). Propagate prefix values downward and aggregate totals at leaves.
