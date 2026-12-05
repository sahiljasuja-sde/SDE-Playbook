---
title: Vertical Order Traversal of a Binary Tree
order: 8
subsection: BFS and Level Order
difficulty: Hard
leetcode: https://leetcode.com/problems/vertical-order-traversal-of-a-binary-tree/
tags: [dsa, cpp, trees, bfs, sorting, ordered-map]
---

# LeetCode 987 — Vertical Order Traversal of a Binary Tree

**LeetCode:** [Vertical Order Traversal of a Binary Tree](https://leetcode.com/problems/vertical-order-traversal-of-a-binary-tree/)

## Problem

Given the `root` of a binary tree, calculate its **vertical order traversal**. Root is at `(row = 0, col = 0)`. For each node at `(row, col)`, its left child is at `(row + 1, col - 1)` and right child is at `(row + 1, col + 1)`. Report columns from leftmost to rightmost; within the same column, sort by **`row` ascending**, breaking ties at the exact same `(row, col)` by **`val` ascending**.

**Example:**
```text
Input:  root = [3, 9, 20, null, null, 15, 7]
Output: {{9}, {3, 15}, {20}, {7}}
Explanation: Col -1: {9}; Col 0: {3 (row 0), 15 (row 2)}; Col 1: {20}; Col 2: {7}.
```

---

## Optimal Approach: Coordinate BFS + Ordered Column Map (`col -> vector<{row, val}>`)

### 1. Core Intuition

1. Run BFS storing `{node, row, col}` in a queue, recording `{row, node->val}` inside `map<int, vector<pair<int, int>>> cols` keyed by `col`.
2. Because `std::map` keeps `col` keys sorted from smallest (leftmost) to largest (rightmost), iterate over each column's entries, call `std::sort` (which naturally sorts `pair<int, int>` lexicographically by `row` first, then `val` second!), and extract the sorted values.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <map>
#include <queue>
#include <tuple>
#include <utility>
#include <vector>
using namespace std;

class Solution {
public:
    vector<vector<int>> verticalTraversal(TreeNode* root) {
        if (!root) return {};

        map<int, vector<pair<int, int>>> cols;  // col -> list of {row, val}
        queue<tuple<TreeNode*, int, int>> q;
        q.emplace(root, 0, 0);

        while (!q.empty()) {
            auto [node, row, col] = q.front();
            q.pop();

            cols[col].emplace_back(row, node->val);

            if (node->left) q.emplace(node->left, row + 1, col - 1);
            if (node->right) q.emplace(node->right, row + 1, col + 1);
        }

        vector<vector<int>> res;
        res.reserve(cols.size());

        for (auto& [col, entries] : cols) {
            sort(entries.begin(), entries.end());
            vector<int> columnVals;
            columnVals.reserve(entries.size());
            for (const auto& [row, val] : entries) {
                columnVals.push_back(val);
            }
            res.push_back(std::move(columnVals));
        }

        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [1, 2, 3, 4, 6, 5, 7]`

- `cols[-2] = {{2, 4}}`
- `cols[-1] = {{1, 2}}`
- `cols[0]  = {{0, 1}, {2, 6}, {2, 5}}` $\rightarrow$ `sort` orders `{2, 5}` before `{2, 6}` $\rightarrow$ `{1, 5, 6}`
- `cols[1]  = {{1, 3}}`
- `cols[2]  = {{2, 7}}`

**Final Output:** `{{4}, {2}, {1, 5, 6}, {3}, {7}}`

### 4. Why This Works

Storing `{row, val}` pairs inside `map<int, vector<pair<int, int>>>` leverages C++'s built-in lexicographical `pair` comparator to satisfy both row ordering and value tie-breaking cleanly.

### 5. Important Edge Cases

- **Two nodes landing on identical `(row, col)`:** E.g., `root->left->right` and `root->right->left` both have `(row = 2, col = 0)` and are sorted by `val`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \log n)$ | $O(n)$ traversal plus sorting entries across columns ($\sum k_c \log k_c \le n \log n$). |
| **Space** | $O(n)$ | Stores all $n$ `(row, val)` entries across the column map and queue. |

> **Interview Pattern:** 2D Coordinate Grid Projection (`(row + 1, col ± 1)` + `map<col, vector<{row, val}>>`). Always store `row` alongside `val` so same-column ties resolve by depth first and value second.
