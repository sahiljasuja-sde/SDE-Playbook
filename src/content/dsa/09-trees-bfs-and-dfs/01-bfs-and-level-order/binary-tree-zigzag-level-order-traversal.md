---
title: Binary Tree Zigzag Level Order Traversal
order: 2
subsection: BFS and Level Order
difficulty: Medium
leetcode: https://leetcode.com/problems/binary-tree-zigzag-level-order-traversal/
tags: [dsa, cpp, trees, bfs, queue]
---

# LeetCode 103 — Binary Tree Zigzag Level Order Traversal

**LeetCode:** [Binary Tree Zigzag Level Order Traversal](https://leetcode.com/problems/binary-tree-zigzag-level-order-traversal/)

## Problem

Given the `root` of a binary tree, return the **zigzag level order traversal** of its nodes' values (left to right on level 0, right to left on level 1, and alternating thereafter).

**Example:**
```text
Input:  root = [3, 9, 20, null, null, 15, 7]
Output: {{3}, {20, 9}, {15, 7}}
Explanation: Level 0 goes L->R ({3}), level 1 goes R->L ({20, 9}), level 2 goes L->R ({15, 7}).
```

---

## Optimal Approach: Queue BFS with Direct Index Placement

### 1. Core Intuition

Keep the queue traversal strictly left-to-right so children are always discovered in canonical order, and toggle a boolean `leftToRight`:
1. Pre-allocate `vector<int> level(sz)`.
2. For the `i`-th popped node on the current level, compute `int idx = leftToRight ? i : (sz - 1 - i)` and write `level[idx] = curr->val`.
3. Flip `leftToRight = !leftToRight` after each level (avoiding a post-pass `std::reverse`).

### 2. Optimal C++ Solution

```cpp
#include <queue>
#include <vector>
using namespace std;

class Solution {
public:
    vector<vector<int>> zigzagLevelOrder(TreeNode* root) {
        if (!root) return {};

        vector<vector<int>> res;
        queue<TreeNode*> q;
        q.push(root);
        bool leftToRight = true;

        while (!q.empty()) {
            int sz = static_cast<int>(q.size());
            vector<int> level(sz);

            for (int i = 0; i < sz; ++i) {
                TreeNode* curr = q.front();
                q.pop();

                int idx = leftToRight ? i : (sz - 1 - i);
                level[idx] = curr->val;

                if (curr->left) q.push(curr->left);
                if (curr->right) q.push(curr->right);
            }

            res.push_back(std::move(level));
            leftToRight = !leftToRight;
        }

        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [3, 9, 20, null, null, 15, 7]`

- **Level 0 (`sz = 1, leftToRight = true`):** `i = 0 -> idx = 0`, `level = {3}`, push `9, 20`.
- **Level 1 (`sz = 2, leftToRight = false`):**
  - `i = 0` (`val = 9`): `idx = 2 - 1 - 0 = 1` $\rightarrow$ `level[1] = 9`.
  - `i = 1` (`val = 20`): `idx = 2 - 1 - 1 = 0` $\rightarrow$ `level[0] = 20`.
  - `level = {20, 9}`, push `15, 7`.
- **Level 2 (`sz = 2, leftToRight = true`):** `level = {15, 7}`.

**Final Output:** `{{3}, {20, 9}, {15, 7}}`

### 4. Why This Works

Separating traversal order (always left-to-right in the queue) from output slot indexing (`sz - 1 - i`) prevents scrambling grandchild ordering while eliminating extra vector reversals.

### 5. Important Edge Cases

- **Empty tree (`root == nullptr`):** Returns `{}` immediately.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Visits every node once with $O(1)$ indexed writes. |
| **Space** | $O(n)$ | Queue width is at most $O(n)$. |

> **Interview Pattern:** Direction-Indexed BFS (`idx = leftToRight ? i : sz - 1 - i`). Never reverse queue child push order; keep queue order canonical and mirror the write index instead.
