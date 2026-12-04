---
title: Binary Tree Maximum Path Sum
order: 22
subsection: Paths and Ancestors
difficulty: Hard
leetcode: https://leetcode.com/problems/binary-tree-maximum-path-sum/
tags: [dsa, cpp, trees, dfs, tree-dp]
---

# LeetCode 124 — Binary Tree Maximum Path Sum

**LeetCode:** [Binary Tree Maximum Path Sum](https://leetcode.com/problems/binary-tree-maximum-path-sum/)

## Problem

A **path** in a binary tree is a sequence of nodes where each pair of adjacent nodes has an edge connecting them, and a node appears in the sequence **at most once**. The path **does not need to pass through the root**. Return the **maximum path sum** of any non-empty path.

**Example:**
```text
Input:  root = [-10, 9, 20, null, null, 15, 7]
Output: 42
Explanation: Optimal path is 15 -> 20 -> 7 with sum 15 + 20 + 7 = 42.
```

---

## Optimal Approach: Post-Order Max Single-Arm Gain vs. Two-Arm Arch Sum

### 1. Core Intuition

Every non-empty path has a unique highest node `node` (its apex):
1. Compute the maximum downward single-branch gain from `node->left` and `node->right`, clamping negative gains to `0` (`leftGain = max(0, maxGain(node->left))`, `rightGain = max(0, maxGain(node->right))`) because dropping a negative branch strictly improves the sum.
2. **Candidate closed path arching through `node`:** `node->val + leftGain + rightGain`. Update global `maxSum = max(maxSum, node->val + leftGain + rightGain)`.
3. **Contract returned to `node`'s parent:** A path extending upward into `node->parent` can choose **at most one** child branch, so return `node->val + max(leftGain, rightGain)`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <climits>
using namespace std;

class Solution {
    int maxSum = INT_MIN;

    int maxGain(TreeNode* node) {
        if (!node) return 0;

        int leftGain = max(0, maxGain(node->left));
        int rightGain = max(0, maxGain(node->right));

        maxSum = max(maxSum, node->val + leftGain + rightGain);
        return node->val + max(leftGain, rightGain);
    }

public:
    int maxPathSum(TreeNode* root) {
        maxSum = INT_MIN;
        maxGain(root);
        return maxSum;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [-10, 9, 20, null, null, 15, 7]`

- `maxGain(9) = 9`, `maxSum = 9`.
- `maxGain(15) = 15`, `maxSum = 15`; `maxGain(7) = 7`, `maxSum = 15`.
- At `20`: `leftGain = 15, rightGain = 7` $\rightarrow$ `maxSum = max(15, 20 + 15 + 7) = 42`, returns `20 + 15 = 35`.
- At `-10`: `leftGain = 9, rightGain = 35` $\rightarrow$ `maxSum = max(42, -10 + 9 + 35) = 42`.

**Final Output:** `42`

### 4. Why This Works

Clamping child gains at `0` handles negative subtrees seamlessly, while initializing `maxSum = INT_MIN` ensures single-node negative trees still pick the least negative node.

### 5. Important Edge Cases

- **All negative node values (`[-3]` or `[-2, -1]`):** `leftGain = 0, rightGain = 0`, so `maxSum` evaluates `-2` and `-1`, returning `-1` (never `0`, since paths must be non-empty).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single post-order DFS visiting each node once. |
| **Space** | $O(H)$ | Recursion stack depth bounded by tree height $H$. |

> **Interview Pattern:** Clamped Gain + Apex Arch Update (`maxSum = max(maxSum, val + max(0, L) + max(0, R))`). Generalizes Tree Diameter (LC 543) to weighted trees with negative values.
