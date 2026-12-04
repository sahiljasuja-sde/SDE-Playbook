---
title: Maximum Sum BST in Binary Tree
order: 51
subsection: Augmented and Transformed BSTs
difficulty: Hard
leetcode: https://leetcode.com/problems/maximum-sum-bst-in-binary-tree/
tags: [dsa, cpp, trees, bst, tree-dp, dfs]
---

# LeetCode 1373 — Maximum Sum BST in Binary Tree

**LeetCode:** [Maximum Sum BST in Binary Tree](https://leetcode.com/problems/maximum-sum-bst-in-binary-tree/)

## Problem

Given a binary tree `root`, return the **maximum sum of all keys** of any **subtree** which is also a **Binary Search Tree (BST)**. (An empty subtree is a valid BST with sum `0`.)

**Example:**
```text
Input:  root = [1, 4, 3, 2, 4, 2, 5, null, null, null, null, null, null, 4, 6]
Output: 20
Explanation: Right subtree rooted at 3 ([3, 2, 5, null, null, 4, 6]) is a valid BST with sum 20.
```

---

## Optimal Approach: Bottom-Up Subtree Contract `{isBST, minVal, maxVal, sum}`

### 1. Core Intuition

A subtree rooted at `node` is a valid BST **if and only if**:
1. `left.isBST && right.isBST`, AND
2. `left.maxVal < node->val && node->val < right.minVal`.

Return `SubtreeInfo{isBST, minVal, maxVal, sum}` from every post-order call:
- **Null base case (`!node`):** Return `{true, INT_MAX, INT_MIN, 0}` (identity element so leaf nodes satisfy `INT_MIN < node->val < INT_MAX`).
- **When valid BST:** Compute `total = left.sum + right.sum + node->val`, update `maxSum = max(maxSum, total)`, and return `{true, min(left.minVal, node->val), max(right.maxVal, node->val), total}`.
- **When invalid BST:** Return `{false, 0, 0, 0}` (no ancestor can ever form a valid BST containing this subtree).

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <climits>
using namespace std;

class Solution {
    struct SubtreeInfo {
        bool isBST;
        int minVal;
        int maxVal;
        int sum;
    };

    int maxSum = 0;

    SubtreeInfo dfs(TreeNode* node) {
        if (!node) {
            return {true, INT_MAX, INT_MIN, 0};
        }

        SubtreeInfo left = dfs(node->left);
        SubtreeInfo right = dfs(node->right);

        if (left.isBST && right.isBST &&
            left.maxVal < node->val && node->val < right.minVal) {
            int currSum = left.sum + right.sum + node->val;
            maxSum = max(maxSum, currSum);
            return {
                true,
                min(left.minVal, node->val),
                max(right.maxVal, node->val),
                currSum
            };
        }

        return {false, 0, 0, 0};
    }

public:
    int maxSumBST(TreeNode* root) {
        maxSum = 0;
        dfs(root);
        return maxSum;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [1, 4, 3, 2, 4, 2, 5, null, null, null, null, null, null, 4, 6]`

- Subtree at `5` (`[5, 4, 6]`): valid BST (`4 < 5 < 6`), `sum = 15`, `maxSum = 15`.
- Subtree at `3` (`[3, 2, 5, null, null, 4, 6]`): `left.maxVal = 2 < 3 < right.minVal = 4` $\rightarrow$ valid BST, `sum = 2 + 15 + 3 = 20`, `maxSum = 20`.
- Root `1`: `left.maxVal = 4` is not `< 1` $\rightarrow$ returns `{false, 0, 0, 0}`.

**Final Output:** `20`

### 4. Why This Works

Aggregating `{isBST, minVal, maxVal, sum}` bottom-up validates BST bounds and computes subtree sums in $O(1)$ per node without re-traversing subtrees.

### 5. Important Edge Cases

- **All negative node values (`[-4, -2, -5]`):** `maxSum` stays `0` because the empty subtree is a valid BST of sum `0`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single post-order traversal with $O(1)$ struct operations per node. |
| **Space** | $O(H)$ | Recursion stack depth bounded by tree height $H$. |

> **Interview Pattern:** Bottom-Up BST Certificate `{isBST, minVal, maxVal, agg}`. Use `{true, INT_MAX, INT_MIN, 0}` as the null identity so leaves inherit their own value as both `minVal` and `maxVal`.
