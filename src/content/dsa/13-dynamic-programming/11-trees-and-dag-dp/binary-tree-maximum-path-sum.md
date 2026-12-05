---
title: Binary Tree Maximum Path Sum
order: 1092
difficulty: Hard
leetcode: https://leetcode.com/problems/binary-tree-maximum-path-sum/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, tree-dp, dfs]
subsection: "Dynamic Programming - Trees and DAG DP"
---

# LeetCode 124 — Binary Tree Maximum Path Sum

**LeetCode:** [Binary Tree Maximum Path Sum](https://leetcode.com/problems/binary-tree-maximum-path-sum/)

## Problem

A **path** in a binary tree is a sequence of nodes where each pair of adjacent nodes in the sequence has an edge connecting them. A node can only appear in the sequence **at most once**. Note that the path does not need to pass through the root. The **path sum** of a path is the sum of the node's values in the path.

Given the `root` of a binary tree, return *the maximum **path sum** of any **non-empty** path*.

**Example:**
```text
Input:  root = [-10, 9, 20, null, null, 15, 7]
Output: 42
Explanation: The optimal path is 15 -> 20 -> 7 with path sum 15 + 20 + 7 = 42.
```

---

## Optimal Approach: Single-Branch Upward Gain vs Inverted-V Bridge Tree DP ($O(N)$)

### 1. Core Intuition

Every simple path in a binary tree has a **unique highest node** (its lowest common ancestor `node`) where the path either starts/ends or bends from the left subtree through `node` into the right subtree:
1. **Clamped single-branch gains:** Negative child subtrees only hurt a path, so clamp each child's upward contribution at `0`:
   $$\text{leftGain} = \max(0,\; \text{maxGain}(\text{node}\to\text{left})), \qquad \text{rightGain} = \max(0,\; \text{maxGain}(\text{node}\to\text{right}))$$
2. **Global bridge update (both branches used):** Update the global answer with the inverted-V path peaked at `node`:
   $$\text{globalMax} = \max(\text{globalMax},\; \text{node}\to\text{val} + \text{leftGain} + \text{rightGain})$$
3. **Return value to parent (at most one branch used):** A path continuing upward to `node`'s parent cannot split into both children, so return only the better single branch:
   $$\text{return } \text{node}\to\text{val} + \max(\text{leftGain},\; \text{rightGain})$$

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <climits>
using namespace std;

class Solution {
    int globalMax = INT_MIN;

    int maxGain(TreeNode* node) {
        if (node == nullptr) {
            return 0;
        }

        int leftGain = max(0, maxGain(node->left));
        int rightGain = max(0, maxGain(node->right));

        // Path turning at `node` (cannot extend upward to parent)
        globalMax = max(globalMax, node->val + leftGain + rightGain);

        // Best single-branch path extendable upward to `node`'s parent
        return node->val + max(leftGain, rightGain);
    }

public:
    int maxPathSum(TreeNode* root) {
        maxGain(root);
        return globalMax;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [-10, 9, 20, null, null, 15, 7]`

- Leaf `9`: `leftGain = 0, rightGain = 0`, `globalMax = 9`, returns `9`.
- Leaf `15`: `globalMax = 15`, returns `15`.
- Leaf `7`: `globalMax = 15`, returns `7`.
- Node `20`: `leftGain = 15, rightGain = 7`, `globalMax = max(15, 20 + 15 + 7) = 42`, returns `20 + 15 = 35`.
- Root `-10`: `leftGain = 9, rightGain = 35`, `globalMax = max(42, -10 + 9 + 35) = 42`, returns `25`.

**Final Output:** `42`

### 4. Why This Works

Separating the **closed path score at `node`** (`val + leftGain + rightGain`) from the **open single-chain return value** (`val + max(leftGain, rightGain)`) ensures every valid non-empty simple path is evaluated at its unique highest vertex without ever creating a degree-3 fork.

### 5. Important Edge Cases & Follow-Ups

- **All negative nodes (`root = [-3]` or `[-2, -1]`):** Initializing `globalMax = INT_MIN` and always including `node->val` ensures non-empty paths are evaluated properly (returning `-3` and `-1`, never `0`).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(N)$ | Postorder traversal visits each node once in $O(1)$ work. |
| **Space** | $O(H)$ | Recursion depth bounded by tree height $H$. |

> **Interview Pattern:** Path-Turning Tree DP (`update globalMax with left + node + right`, `return node + max(left, right)`).
