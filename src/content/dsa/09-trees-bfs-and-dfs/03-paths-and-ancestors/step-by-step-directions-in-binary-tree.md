---
title: Step-By-Step Directions in Binary Tree (LCA-Anchored)
order: 61
subsection: Paths and Ancestors
difficulty: Medium
leetcode: https://leetcode.com/problems/step-by-step-directions-from-a-binary-tree-node-to-another/
tags: [dsa, cpp, trees, dfs, lca, backtracking]
---

# LeetCode 2096 — Step-By-Step Directions From a Binary Tree Node to Another (LCA-Anchored)

**LeetCode:** [Step-By-Step Directions From a Binary Tree Node to Another](https://leetcode.com/problems/step-by-step-directions-from-a-binary-tree-node-to-another/)

## Problem

Given the `root` of a binary tree with `n` nodes uniquely valued from `1` to `n`, along with `startValue` and `destValue`, find their **Lowest Common Ancestor (LCA)** and construct the shortest path string consisting of `'U'` moves up to the LCA followed by `'L'`/`'R'` moves down to `destValue`.

**Example:**
```text
Input:  root = [5, 1, 2, 3, null, 6, 4], startValue = 3, destValue = 6
Output: "UURL"
Explanation: LCA(3, 6) is 5; 2 steps up from 3 to 5 ("UU") + path from 5 to 6 ("RL") = "UURL".
```

---

## Optimal Approach: Direct LCA Anchor + Upward Depth & Downward Path DFS

### 1. Core Intuition

Anchor the two halves of the shortest path directly at `lca = findLCA(root, startValue, destValue)`:
1. **Locate `lca`:** Standard post-order LCA search matching `node->val == startValue || node->val == destValue`.
2. **Upward leg (`'U'`s):** Compute `int upSteps = depthFrom(lca, startValue, 0)`—every edge from `startValue` up to `lca` is simply `'U'`, yielding `string(upSteps, 'U')`.
3. **Downward leg (`'L'`/`'R'`s):** Run backtracking DFS starting **at `lca`** (instead of `root`, avoiding scanning unrelated subtrees!) to record `downPath` to `destValue`.
4. Return `string(upSteps, 'U') + downPath`.

### 2. Optimal C++ Solution

```cpp
#include <string>
using namespace std;

class Solution {
    TreeNode* findLCA(TreeNode* node, int p, int q) {
        if (!node || node->val == p || node->val == q) {
            return node;
        }
        TreeNode* left = findLCA(node->left, p, q);
        TreeNode* right = findLCA(node->right, p, q);
        if (left && right) return node;
        return left ? left : right;
    }

    int depthFrom(TreeNode* node, int target, int depth) {
        if (!node) return -1;
        if (node->val == target) return depth;

        int leftDepth = depthFrom(node->left, target, depth + 1);
        if (leftDepth != -1) return leftDepth;
        return depthFrom(node->right, target, depth + 1);
    }

    bool buildDownPath(TreeNode* node, int target, string& path) {
        if (!node) return false;
        if (node->val == target) return true;

        path.push_back('L');
        if (buildDownPath(node->left, target, path)) return true;
        path.pop_back();

        path.push_back('R');
        if (buildDownPath(node->right, target, path)) return true;
        path.pop_back();

        return false;
    }

public:
    string getDirections(TreeNode* root, int startValue, int destValue) {
        TreeNode* lca = findLCA(root, startValue, destValue);
        int upSteps = depthFrom(lca, startValue, 0);

        string downPath;
        buildDownPath(lca, destValue, downPath);

        return string(upSteps, 'U') + downPath;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [5, 1, 2, 3, null, 6, 4]`, `startValue = 3`, `destValue = 6`

1. `findLCA(5, 3, 6)` returns node `5`.
2. `depthFrom(5, 3, 0)` finds `3` at depth `2` $\rightarrow$ `string(2, 'U') = "UU"`.
3. `buildDownPath(5, 6, downPath)` records `"RL"`.
4. Result: `"UU" + "RL" = "UURL"`.

**Final Output:** `"UURL"`

### 4. Why This Works

Starting both leg searches at `lca` restricts path-building work strictly to the subtree rooted at `lca` and avoids storing a full root-to-start direction string.

### 5. Important Edge Cases

- **`startValue == lca` (`start = 5, dest = 6`):** `upSteps = 0`, `string(0, 'U')` is `""`, returning `"RL"`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Linear LCA search plus linear leg traversals inside `lca`'s subtree. |
| **Space** | $O(H)$ | Recursion stack and `downPath` bounded by tree height $H$. |

> **Interview Pattern:** LCA-Rooted Two-Leg Path Construction (`string(depth(lca, start), 'U') + path(lca, dest)`).
