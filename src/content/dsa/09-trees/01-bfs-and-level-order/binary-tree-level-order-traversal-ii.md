---
title: Binary Tree Level Order Traversal II
order: 3
subsection: BFS and Level Order
difficulty: Medium
leetcode: https://leetcode.com/problems/binary-tree-level-order-traversal-ii/
tags: [dsa, cpp, trees, bfs, queue]
---

# LeetCode 107 — Binary Tree Level Order Traversal II

**LeetCode:** [Binary Tree Level Order Traversal II](https://leetcode.com/problems/binary-tree-level-order-traversal-ii/)

## Problem

Given the `root` of a binary tree, return the **bottom-up level order traversal** of its nodes' values (from left to right, level by level from leaf to root).

**Example:**
```text
Input:  root = [3, 9, 20, null, null, 15, 7]
Output: {{15, 7}, {9, 20}, {3}}
Explanation: Standard top-down levels {{3}, {9, 20}, {15, 7}} reversed from bottom to top.
```

---

## Optimal Approach: Top-Down Queue BFS + Final Vector Reversal

### 1. Core Intuition

Run standard top-down level-order BFS to collect `res` in $O(n)$ time without costly front insertions (`vector::insert(begin())` would take $O(H^2)$ vector shifts), then call `std::reverse(res.begin(), res.end())` once at the end in $O(H)$ swaps.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <queue>
#include <vector>
using namespace std;

class Solution {
public:
    vector<vector<int>> levelOrderBottom(TreeNode* root) {
        if (!root) return {};

        vector<vector<int>> res;
        queue<TreeNode*> q;
        q.push(root);

        while (!q.empty()) {
            int sz = static_cast<int>(q.size());
            vector<int> level;
            level.reserve(sz);

            for (int i = 0; i < sz; ++i) {
                TreeNode* curr = q.front();
                q.pop();

                level.push_back(curr->val);
                if (curr->left) q.push(curr->left);
                if (curr->right) q.push(curr->right);
            }

            res.push_back(std::move(level));
        }

        reverse(res.begin(), res.end());
        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [3, 9, 20, null, null, 15, 7]`

1. BFS builds `res = {{3}, {9, 20}, {15, 7}}`.
2. `reverse(res.begin(), res.end())` swaps `res[0]` and `res[2]` via $O(1)$ move swaps.

**Final Output:** `{{15, 7}, {9, 20}, {3}}`

### 4. Why This Works

`std::reverse` on `vector<vector<int>>` swaps internal vector pointers in $O(1)$ per level rather than copying elements, avoiding $O(n^2)$ front-insertion overhead on skewed trees.

### 5. Important Edge Cases

- **Empty tree (`root == nullptr`):** Returns `{}`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | $O(n)$ BFS traversal + $O(H)$ move-swaps during `std::reverse`. |
| **Space** | $O(n)$ | Queue stores up to $O(n)$ nodes at the widest level. |

> **Interview Pattern:** Append + `std::reverse` vs. Front Insertion. Always `push_back` during traversal and `reverse` once at the end to keep outer-container updates strictly linear.
