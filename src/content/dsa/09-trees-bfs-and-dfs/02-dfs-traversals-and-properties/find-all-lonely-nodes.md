---
title: Find All Lonely Nodes
order: 59
subsection: DFS Traversals and Properties
difficulty: Easy
leetcode: https://leetcode.com/problems/find-all-lonely-nodes/
tags: [dsa, cpp, trees, dfs, recursion]
---

# LeetCode 1469 — Find All Lonely Nodes

**LeetCode:** [Find All Lonely Nodes](https://leetcode.com/problems/find-all-lonely-nodes/)

## Problem

In a binary tree, a **lonely** node is a node that is the **only child** of its parent node. The root of the tree is not lonely because it does not have a parent node. Given the `root` of a binary tree, return an array containing the values of all lonely nodes in the tree (in any order).

**Example:**
```text
Input:  root = [1, 2, 3, null, 4]
Output: {4}
Explanation: Node 2 has no left child and only right child 4, making 4 the sole lonely node.
```

---

## Optimal Approach: Pre-Order Single-Child Inspection DFS

### 1. Core Intuition

Whether a child is lonely is determined solely by its **parent**:
- If `node->left && !node->right`, record `node->left->val`.
- If `node->right && !node->left`, record `node->right->val`.
- Recursively visit `node->left` and `node->right`.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
    void dfs(TreeNode* node, vector<int>& lonely) {
        if (!node) return;

        if (node->left && !node->right) {
            lonely.push_back(node->left->val);
        } else if (node->right && !node->left) {
            lonely.push_back(node->right->val);
        }

        dfs(node->left, lonely);
        dfs(node->right, lonely);
    }

public:
    vector<int> getLonelyNodes(TreeNode* root) {
        vector<int> lonely;
        dfs(root, lonely);
        return lonely;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [7, 1, 4, 6, null, 5, 3, null, null, null, null, null, 2]`

- Node `7`: both `1` and `4` exist $\rightarrow$ neither lonely.
- Node `1`: only left child `6` exists $\rightarrow$ push `6`.
- Node `4`: both `5` and `3` exist $\rightarrow$ Node `3` has only right child `2` $\rightarrow$ push `2`.

**Final Output:** `{6, 2}`

### 4. Why This Works

Checking sibling exclusivity at the parent avoids passing `hasSibling` flags down recursive frames.

### 5. Important Edge Cases

- **Full binary tree (every internal node has 2 children):** Zero lonely nodes exist, returning `{}`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Visits each node once. |
| **Space** | $O(H)$ | Recursion stack depth bounded by tree height $H$ (excluding output vector). |

> **Interview Pattern:** Parent-Side Child Exclusivity (`(left != nullptr) ^ (right != nullptr)`).
