---
title: House Robber III
order: 49
subsection: Tree DP and Greedy Problems
difficulty: Medium
leetcode: https://leetcode.com/problems/house-robber-iii/
tags: [dsa, cpp, trees, tree-dp, dfs]
---

# LeetCode 337 — House Robber III

**LeetCode:** [House Robber III](https://leetcode.com/problems/house-robber-iii/)

## Problem

The thief has found a binary-tree-shaped neighborhood. If two directly-linked houses (parent and child) are broken into on the same night, the police will be contacted. Given the `root` of the binary tree, return the **maximum amount of money** the thief can rob without alerting the police.

**Example:**
```text
Input:  root = [3, 2, 3, null, 3, null, 1]
Output: 7
Explanation: Rob root (3) + grandchildren (3 + 1) = 7.
```

---

## Optimal Approach: Post-Order Two-State Tree DP (`{robNode, skipNode}`)

### 1. Core Intuition

At every `node`, return a pair `{robThis, skipThis}` bottom-up from its children:
1. **`robThis` (Rob `node`):** Neither child may be robbed, so add `node->val` to the `skip` values of both subtrees:
   $$\text{robThis} = \text{node}\rightarrow\text{val} + \text{left.second} + \text{right.second}$$
2. **`skipThis` (Do not rob `node`):** Each child is independently free to be either robbed or skipped, so take the maximum of both states from each subtree:
   $$\text{skipThis} = \max(\text{left.first}, \text{left.second}) + \max(\text{right.first}, \text{right.second})$$

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <utility>
using namespace std;

class Solution {
    // Returns {maxMoneyIfRobbed, maxMoneyIfSkipped}
    pair<int, int> dfs(TreeNode* node) {
        if (!node) return {0, 0};

        auto [robLeft, skipLeft] = dfs(node->left);
        auto [robRight, skipRight] = dfs(node->right);

        int robThis = node->val + skipLeft + skipRight;
        int skipThis = max(robLeft, skipLeft) + max(robRight, skipRight);

        return {robThis, skipThis};
    }

public:
    int rob(TreeNode* root) {
        auto [robRoot, skipRoot] = dfs(root);
        return max(robRoot, skipRoot);
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [3, 2, 3, null, 3, null, 1]`

- Leaf `3` (under `2`): `{3, 0}`; Leaf `1` (under `3`): `{1, 0}`.
- Node `2`: `rob = 2 + 0 = 2`, `skip = max(3, 0) = 3` $\rightarrow$ `{2, 3}`.
- Node `3`: `rob = 3 + 0 = 3`, `skip = max(1, 0) = 1` $\rightarrow$ `{3, 1}`.
- Root `3`: `rob = 3 + 3 + 1 = 7`, `skip = max(2, 3) + max(3, 1) = 6` $\rightarrow$ `max(7, 6) = 7`.

**Final Output:** `7`

### 4. Why This Works

Returning both `{robThis, skipThis}` eliminates overlapping subproblems without needing a `TreeNode* -> int` memoization hash map.

### 5. Important Edge Cases

- **Skipping two consecutive levels (`[4, 1, null, 2, null, 3]`):** `skipThis` allows `max(robLeft, skipLeft)` so skipping both `1` and `2` to rob `4 + 3 = 7` is captured naturally.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Visits each node once in a single post-order pass. |
| **Space** | $O(H)$ | Recursion stack depth bounded by tree height $H$ ($O(\log n)$ balanced, $O(n)$ skewed). |

> **Interview Pattern:** Two-State Subtree DP (`{take, skip}`). Whenever a parent's choice constrains direct children, return `{takeNode, skipNode}` bottom-up.
