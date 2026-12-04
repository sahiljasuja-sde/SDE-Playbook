---
title: Binary Tree Vertical Order Traversal
order: 70
subsection: BFS and Level Order
difficulty: Medium
leetcode: https://leetcode.com/problems/binary-tree-vertical-order-traversal/
tags: [dsa, cpp, trees, bfs, hash-map]
---

# LeetCode 314 — Binary Tree Vertical Order Traversal

**LeetCode:** [Binary Tree Vertical Order Traversal](https://leetcode.com/problems/binary-tree-vertical-order-traversal/)

## Problem Overview

Group a binary tree's node values into columns from leftmost horizontal offset to rightmost horizontal offset; nodes sharing the exact same row and column must appear **left-to-right** in level order.

**Example:**
```text
Input:  root = [3, 9, 8, 4, 0, 1, 7]
Output: {{4}, {9}, {3, 0, 1}, {8}, {7}}
Explanation: Column -2: {4}; Col -1: {9}; Col 0: {3, 0, 1} (top-to-bottom, left-to-right); Col 1: {8}; Col 2: {7}.
```

---

## Optimal Approach: $O(n)$ Level-Order BFS with `[minCol, maxCol]` Range Tracking

### 1. Core Intuition

1. Assign `root` column `0`; stepping left transitions to `col - 1`, and stepping right transitions to `col + 1`.
2. Use **BFS** (`queue<pair<TreeNode*, int>>`) rather than DFS so nodes are naturally visited **top-to-bottom and left-to-right** within every column without sorting by row!
3. Instead of an $O(n \log n)$ ordered `std::map`, store buckets in `unordered_map<int, vector<int>> cols` while tracking `minCol` and `maxCol`. Because column indices form a contiguous integer range `[minCol, maxCol]`, iterate `for (int c = minCol; c <= maxCol; ++c)` at the end in strict $O(n)$ time!

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <queue>
#include <unordered_map>
#include <utility>
#include <vector>
using namespace std;

class Solution {
public:
    vector<vector<int>> verticalOrder(TreeNode* root) {
        if (!root) return {};

        unordered_map<int, vector<int>> cols;
        queue<pair<TreeNode*, int>> q;
        q.push({root, 0});

        int minCol = 0;
        int maxCol = 0;

        while (!q.empty()) {
            auto [node, col] = q.front();
            q.pop();

            cols[col].push_back(node->val);
            minCol = min(minCol, col);
            maxCol = max(maxCol, col);

            if (node->left) {
                q.push({node->left, col - 1});
            }
            if (node->right) {
                q.push({node->right, col + 1});
            }
        }

        vector<vector<int>> res;
        res.reserve(maxCol - minCol + 1);
        for (int c = minCol; c <= maxCol; ++c) {
            res.push_back(std::move(cols[c]));
        }
        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [3, 9, 8, 4, 0, 1, 7]`

- Pop `(3, 0)` $\rightarrow$ `cols[0] = {3}`, enqueue `(9, -1)`, `(8, 1)`.
- Pop `(9, -1)` $\rightarrow$ `cols[-1] = {9}`, enqueue `(4, -2)`, `(0, 0)`.
- Pop `(8, 1)` $\rightarrow$ `cols[1] = {8}`, enqueue `(1, 0)`, `(7, 2)`.
- Pop `(4, -2), (0, 0), (1, 0), (7, 2)` $\rightarrow$ `cols[0]` becomes `{3, 0, 1}`, `minCol = -2`, `maxCol = 2`.
- Collect `c = -2 .. 2` $\rightarrow$ `{{4}, {9}, {3, 0, 1}, {8}, {7}}`.

**Final Output:** `{{4}, {9}, {3, 0, 1}, {8}, {7}}`

### 4. Why This Works

BFS guarantees monotonically non-decreasing depth and left-to-right sibling order, while `[minCol, maxCol]` indexing eliminates $O(\log n)$ tree-map lookups.

### 5. Important Edge Cases

- **Empty tree (`nullptr`):** Guarded upfront to return `{}` before reading `cols[0]`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ average | Single BFS pass plus contiguous `[minCol, maxCol]` bucket collection. |
| **Space** | $O(n)$ | `cols` map and BFS queue hold $O(n)$ elements. |

> **Interview Pattern:** Contiguous-Range HashMap BFS (`minCol..maxCol`). Whenever integer keys form an unbroken interval, pair `unordered_map` with `[minKey, maxKey]` to beat `std::map`'s $O(n \log n)$ sort.
