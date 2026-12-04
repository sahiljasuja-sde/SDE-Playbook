---
title: Binary Tree Maximum Path Sum
order: 66
subsection: "Trees & Tries"
difficulty: Hard
leetcode: https://leetcode.com/problems/binary-tree-maximum-path-sum/
tags: [dsa, cpp, faang-160, trees, binary-tree, dfs, dynamic-programming]
---

# LeetCode 124 — Binary Tree Maximum Path Sum

**LeetCode:** [Binary Tree Maximum Path Sum](https://leetcode.com/problems/binary-tree-maximum-path-sum/)

## Problem

A **path** in a binary tree is a sequence of nodes where each pair of adjacent nodes has an edge connecting them, and a node can appear in the sequence **at most once**. Note that the path does not need to pass through the root. Return the **maximum path sum** of any non-empty path.

**Example:**
```text
Input:  root = [-10, 9, 20, null, null, 15, 7]
Output: 42
Explanation: Optimal path is 15 -> 20 -> 7 with sum 15 + 20 + 7 = 42.
```

---

## Optimal Approach: Tree DP (Single-Arm Gain Upward vs. Arch Path Globally)

### 1. Core Intuition

Distinguish two quantities at every node `u`:
1. **Arch path peaking at `u` (cannot be extended further upward):** Uses `u->val` plus any **non-negative** left and right single-arm gains:
   $$\text{archSum} = u\rightarrow\text{val} + \max(0, \text{leftGain}) + \max(0, \text{rightGain})$$
   Update `maxSum = max(maxSum, archSum)`.
2. **Single-arm gain returned to `u`'s parent (can only pick at most one child branch so the path stays simple without branching):**
   $$\text{returnGain} = \max(0,\; u\rightarrow\text{val} + \max(\text{leftGain}, \text{rightGain}))$$

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <climits>
using namespace std;

struct TreeNode {
    int val;
    TreeNode* left;
    TreeNode* right;
    TreeNode() : val(0), left(nullptr), right(nullptr) {}
    TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
    TreeNode(int x, TreeNode* left, TreeNode* right) : val(x), left(left), right(right) {}
};

class Solution {
    int maxSum = INT_MIN;

    int maxGain(TreeNode* node) {
        if (node == nullptr) return 0;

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

- `maxGain(9)`: `leftGain = 0, rightGain = 0` $\rightarrow$ `maxSum = 9`, returns `9`.
- `maxGain(15)`: `maxSum = 15`, returns `15`.
- `maxGain(7)`: `maxSum = 15`, returns `7`.
- `maxGain(20)`: `leftGain = 15, rightGain = 7` $\rightarrow$ `maxSum = max(15, 20 + 15 + 7) = 42`, returns `20 + 15 = 35`.
- `maxGain(-10)`: `leftGain = 9, rightGain = 35` $\rightarrow$ `-10 + 9 + 35 = 34 < 42`.

**Final Output:** `42`

### 4. Why This Works

Clamping `leftGain = max(0, ...)` and `rightGain = max(0, ...)` automatically prunes negative-sum subtrees, while seeding `maxSum = INT_MIN` guarantees non-empty paths are always selected even when every node in the tree is negative.

### 5. Important Edge Cases & Follow-Ups

- **All negative nodes (`[-3]` or `[-2, -1]`):** `leftGain` and `rightGain` clamp to `0`, so `maxSum` captures the single least-negative node (`-3` or `-1`).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Visits each node once in a post-order traversal. |
| **Space** | $O(h)$ | Recursion stack depth equals tree height $h$. |

> **Interview Pattern:** Asymmetric Tree DP Return (`node->val + max(leftGain, rightGain)` upward; `node->val + leftGain + rightGain` global update). Always clamp negative child gains to `0`.
