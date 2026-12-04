---
title: Maximum Width of Binary Tree
order: 16
subsection: BFS and Level Order
difficulty: Medium
leetcode: https://leetcode.com/problems/maximum-width-of-binary-tree/
tags: [dsa, cpp, trees, bfs, queue, indexing]
---

# LeetCode 662 — Maximum Width of Binary Tree

**LeetCode:** [Maximum Width of Binary Tree](https://leetcode.com/problems/maximum-width-of-binary-tree/)

## Problem

Given the `root` of a binary tree, return the **maximum width** of the given tree. The width of one level is defined as the length between the end-nodes (the leftmost and rightmost **non-null** nodes), where null nodes between the end-nodes that would be present in a complete binary tree are also counted into the length calculation.

**Example:**
```text
Input:  root = [1, 3, 2, 5, 3, null, 9]
Output: 4
Explanation: Level 2 spans indices 0 (node 5) through 3 (node 9), giving width 3 - 0 + 1 = 4.
```

---

## Optimal Approach: Level-Normalized Complete-Binary-Tree Heap Indexing via BFS

### 1. Core Intuition

In a 0-indexed complete binary tree, a node at index `idx` has:
- Left child at `2 * idx`
- Right child at `2 * idx + 1`

**Overflow Prevention:** On a skewed tree of depth `3000`, `2^3000` overflows even 64-bit integers! Because width on any level only depends on **relative** index differences, subtract the level's leftmost index `base = q.front().second` from every node's index on that level (`uint64_t normIdx = rawIdx - base`) before computing `2 * normIdx` and `2 * normIdx + 1`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <cstdint>
#include <queue>
#include <utility>
using namespace std;

class Solution {
public:
    int widthOfBinaryTree(TreeNode* root) {
        if (!root) return 0;

        uint64_t maxWidth = 0;
        queue<pair<TreeNode*, uint64_t>> q;
        q.emplace(root, 0ULL);

        while (!q.empty()) {
            int sz = static_cast<int>(q.size());
            uint64_t base = q.front().second;
            uint64_t first = 0, last = 0;

            for (int i = 0; i < sz; ++i) {
                auto [node, rawIdx] = q.front();
                q.pop();

                uint64_t idx = rawIdx - base;
                if (i == 0) first = idx;
                if (i == sz - 1) last = idx;

                if (node->left) q.emplace(node->left, 2 * idx);
                if (node->right) q.emplace(node->right, 2 * idx + 1);
            }

            maxWidth = max(maxWidth, last - first + 1);
        }

        return static_cast<int>(maxWidth);
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [1, 3, 2, 5, 3, null, 9]`

- **Level 0:** `base = 0`, `first = 0, last = 0`, `width = 1`; push `(3, 0)`, `(2, 1)`.
- **Level 1:** `base = 0`, `first = 0, last = 1`, `width = 2`; push `(5, 0)`, `(3, 1)`, `(9, 3)`.
- **Level 2:** `base = 0`, `first = 0, last = 3`, `width = 3 - 0 + 1 = 4`.

**Final Output:** `4`

### 4. Why This Works

Normalizing `idx = rawIdx - base` resets the leftmost node of every level to index `0`, keeping indices bounded by the true level width rather than exponential depth powers.

### 5. Important Edge Cases

- **Deep single-branch skewed tree (`depth = 3000`):** `base` equals `rawIdx` at every level, so `idx` stays `0` at every single level with zero integer overflow.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Visits every node once during level-order BFS. |
| **Space** | $O(n)$ | Queue holds at most one level of `(TreeNode*, uint64_t)` pairs. |

> **Interview Pattern:** Re-Zeroed Heap Indexing (`idx = rawIdx - levelMinIdx`). Always normalize complete-tree indices per level to prevent 64-bit overflow on deep trees.
That completes Batch 1 (Files 1–16: Patterns 1 & 2) of Trees_Master_Guide.pdf (06-trees/). Say next to generate Batch 2 (Files 17–32: Patterns 3 & 4 — Path Sums & Lowest Common Ancestor).
