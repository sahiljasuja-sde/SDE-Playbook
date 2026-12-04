---
title: House Robber III
order: 1091
difficulty: Medium
leetcode: https://leetcode.com/problems/house-robber-iii/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, tree-dp, dfs]
subsection: "Dynamic Programming - Trees and DAG DP"
---

# LeetCode 337 — House Robber III

**LeetCode:** [House Robber III](https://leetcode.com/problems/house-robber-iii/)

## Problem

The thief has found himself a new place for his thievery again. There is only one entrance to this area, called `root`. Besides the `root`, each house has one and only one parent house. After a tour, the smart thief realized that all houses in this place form a **binary tree**. It will automatically contact the police if **two directly-linked houses were broken into on the same night**.

Given the `root` of the binary tree, return *the maximum amount of money the thief can rob **without alerting the police***.

**Example:**
```text
Input:  root = [3, 2, 3, null, 3, null, 1]
Output: 7
Explanation: Rob root (3) + leaf 3 + leaf 1 = 7 (cannot rob children 2 and 3).
```

---

## Optimal Approach: Postorder Pair-State Tree DP (`{robNode, skipNode}`) ($O(N)$)

### 1. Core Intuition

At every `TreeNode* node`, the subtree's optimal decision depends **only** on whether `node` itself is robbed or skipped. Return a 2-tuple `{robNode, skipNode}` from a single postorder DFS:
1. **`robNode`:** If you rob `node`, you **cannot** rob either child (`node->left` or `node->right`), so you must take their `skip` states:
   $$\text{robNode} = \text{node}\to\text{val} + \text{left.skip} + \text{right.skip}$$
2. **`skipNode`:** If you skip `node`, each child is completely free to choose whichever of its own `{rob, skip}` states yields more money:
   $$\text{skipNode} = \max(\text{left.rob},\; \text{left.skip}) + \max(\text{right.rob},\; \text{right.skip})$$

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <utility>
using namespace std;

class Solution {
    // Returns {maxMoneyIfNodeRobbed, maxMoneyIfNodeSkipped}
    pair<int, int> dfs(TreeNode* node) {
        if (node == nullptr) {
            return {0, 0};
        }

        auto [leftRob, leftSkip] = dfs(node->left);
        auto [rightRob, rightSkip] = dfs(node->right);

        int robThis = node->val + leftSkip + rightSkip;
        int skipThis = max(leftRob, leftSkip) + max(rightRob, rightSkip);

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

- Left-right leaf (`3`): returns `{3, 0}`.
- Left child (`2`): `rob = 2 + 0 = 2`, `skip = max(3, 0) = 3` $\rightarrow$ `{2, 3}`.
- Right-right leaf (`1`): returns `{1, 0}`.
- Right child (`3`): `rob = 3 + 0 = 3`, `skip = max(1, 0) = 1` $\rightarrow$ `{3, 1}`.
- Root (`3`):
  - `robRoot = 3 + 3 + 1 = 7`.
  - `skipRoot = max(2, 3) + max(3, 1) = 3 + 3 = 6`.
- `max(7, 6) = 7`.

**Final Output:** `7`

### 4. Why This Works

Returning both `{robThis, skipThis}` bottom-up eliminates overlapping recursive calls without needing an `unordered_map<TreeNode*, int>` memo table, reducing space strictly to the recursion call stack.

### 5. Important Edge Cases & Follow-Ups

- **Skipping two consecutive levels (`[4, 1, null, 2, null, 3]`):** Because `skipThis` takes `max(leftRob, leftSkip)` rather than forcing `leftRob`, the thief can skip both `1` and `2` to rob `4 + 3 = 7`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(N)$ | Visits every tree node once in postorder. |
| **Space** | $O(H)$ | Recursion stack proportional to tree height $H$ ($O(\log N)$ balanced, $O(N)$ skewed). |

> **Interview Pattern:** Binary-Choice Subtree State Return (`pair<int, int> {takeRoot, skipRoot}`). Use whenever a tree constraint couples parent and immediate children.
