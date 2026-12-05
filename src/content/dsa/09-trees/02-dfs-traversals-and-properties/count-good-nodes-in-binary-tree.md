---
title: Count Good Nodes in Binary Tree
order: 53
subsection: DFS Traversals and Properties
difficulty: Medium
leetcode: https://leetcode.com/problems/count-good-nodes-in-binary-tree/
tags: [dsa, cpp, trees, dfs, recursion]
---

# LeetCode 1448 — Count Good Nodes in Binary Tree

**LeetCode:** [Count Good Nodes in Binary Tree](https://leetcode.com/problems/count-good-nodes-in-binary-tree/)

## Problem

Given a binary tree `root`, a node `X` in the tree is named **good** if in the path from `root` to `X` there are **no nodes with a value greater than `X`**. Return the number of good nodes in the binary tree.

**Example:**
```text
Input:  root = [3, 1, 4, 3, null, 1, 5]
Output: 4
Explanation: Good nodes are 3 (root), 3 (path 3->1->3), 4 (path 3->4), and 5 (path 3->4->5).
```

---

## Optimal Approach: Top-Down Path-Maximum Propagation DFS

### 1. Core Intuition

Pass the running maximum value `maxSoFar` encountered along the path from `root` down to `node`:
1. If `!node`, return `0`.
2. `node` is good iff `node->val >= maxSoFar` (`int isGood = (node->val >= maxSoFar) ? 1 : 0`).
3. Update `maxSoFar = max(maxSoFar, node->val)` for its descendants.
4. Return `isGood + dfs(node->left, maxSoFar) + dfs(node->right, maxSoFar)`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
using namespace std;

class Solution {
    int dfs(TreeNode* node, int maxSoFar) {
        if (!node) return 0;

        int isGood = (node->val >= maxSoFar) ? 1 : 0;
        int nextMax = max(maxSoFar, node->val);

        return isGood + dfs(node->left, nextMax) + dfs(node->right, nextMax);
    }

public:
    int goodNodes(TreeNode* root) {
        if (!root) return 0;
        return dfs(root, root->val);
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [3, 1, 4, 3, null, 1, 5]`

- `dfs(3, 3)`: `3 >= 3` (`+1`), `nextMax = 3`:
  - Left `dfs(1, 3)`: `1 < 3` (`+0`), `nextMax = 3` $\rightarrow$ left `dfs(3, 3)`: `3 >= 3` (`+1`).
  - Right `dfs(4, 3)`: `4 >= 3` (`+1`), `nextMax = 4` $\rightarrow$ left `dfs(1, 4)` (`+0`), right `dfs(5, 4)` (`+1`).
- Total: `1 + 1 + 1 + 1 = 4`.

**Final Output:** `4`

### 4. Why This Works

Because `nextMax` is passed by value, sibling branches automatically inherit their own independent ancestor path maxima without backtracking.

### 5. Important Edge Cases

- **Negative node values (`[-1, -5, -2]`):** Initializing `maxSoFar = root->val` (`-1`) instead of `0` ensures `-1` is properly counted as good.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Visits each node once in pre-order DFS. |
| **Space** | $O(H)$ | Recursion stack depth bounded by tree height $H$. |

> **Interview Pattern:** Top-Down Prefix Monotonicity (`maxSoFar = max(maxSoFar, node->val)`). Seed `maxSoFar` with `root->val` so negative trees work cleanly.
