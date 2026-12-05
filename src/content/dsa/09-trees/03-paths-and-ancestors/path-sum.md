---
title: Path Sum
order: 17
subsection: Paths and Ancestors
difficulty: Easy
leetcode: https://leetcode.com/problems/path-sum/
tags: [dsa, cpp, trees, dfs, recursion]
---

# LeetCode 112 — Path Sum

**LeetCode:** [Path Sum](https://leetcode.com/problems/path-sum/)

## Problem

Given the `root` of a binary tree and an integer `targetSum`, return `true` if the tree has a **root-to-leaf** path such that adding up all the values along the path equals `targetSum`. A **leaf** is a node with no children.

**Example:**
```text
Input:  root = [5, 4, 8, 11, null, 13, 4, 7, 2, null, null, null, 1], targetSum = 22
Output: true
Explanation: Root-to-leaf path 5 -> 4 -> 11 -> 2 sums to 22.
```

---

## Optimal Approach: Top-Down Remaining-Sum Subtraction DFS

### 1. Core Intuition

Pass the remaining required sum top-down from parent to child:
1. If `!root`, no leaf can be reached along this null branch—return `false`.
2. Subtract `root->val` from the running remaining target: `long long rem = static_cast<long long>(targetSum) - root->val`.
3. If `root` is a leaf (`!root->left && !root->right`), return `rem == 0`.
4. Otherwise return `hasPathSum(root->left, rem) || hasPathSum(root->right, rem)`.

### 2. Optimal C++ Solution

```cpp
class Solution {
    bool dfs(TreeNode* node, long long rem) {
        if (!node) return false;

        rem -= node->val;
        if (!node->left && !node->right) {
            return rem == 0;
        }

        return dfs(node->left, rem) || dfs(node->right, rem);
    }

public:
    bool hasPathSum(TreeNode* root, int targetSum) {
        return dfs(root, targetSum);
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [5, 4, 8, 11, null, 13, 4, 7, 2]`, `targetSum = 22`

- `dfs(5, 22)`: `rem = 17`, not leaf $\rightarrow$ recurse left.
- `dfs(4, 17)`: `rem = 13`, not leaf $\rightarrow$ recurse left.
- `dfs(11, 13)`: `rem = 2`, not leaf $\rightarrow$ recurse left (`7`), then right (`2`).
- `dfs(7, 2)`: `rem = -5`, leaf $\rightarrow$ `false`.
- `dfs(2, 2)`: `rem = 0`, leaf $\rightarrow$ `true` (short-circuits upward).

**Final Output:** `true`

### 4. Why This Works

Checking `rem == 0` strictly when `!node->left && !node->right` prevents false positives at internal nodes whose prefix sum happens to equal `targetSum`.

### 5. Important Edge Cases

- **Empty tree (`root == nullptr`, `targetSum = 0`):** Returns `false` because no root-to-leaf path exists.
- **Single-child internal node hitting `targetSum` (`root = [1, 2]`, `targetSum = 1`):** Node `1` has a left child, so it is not a leaf and returns `false`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Visits each node at most once until a valid leaf is found. |
| **Space** | $O(H)$ | Call stack depth bounded by tree height $H$ ($O(\log n)$ balanced, $O(n)$ skewed). |

> **Interview Pattern:** Top-Down Target Subtraction (`rem -= node->val`). Always verify `!node->left && !node->right` before accepting `rem == 0` on root-to-leaf path problems.
