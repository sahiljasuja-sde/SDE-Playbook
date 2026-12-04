---
title: Find Bottom Left Tree Value
order: 60
subsection: BFS and Level Order
difficulty: Medium
leetcode: https://leetcode.com/problems/find-bottom-left-tree-value/
tags: [dsa, cpp, trees, bfs, queue]
---

# LeetCode 513 — Find Bottom Left Tree Value

**LeetCode:** [Find Bottom Left Tree Value](https://leetcode.com/problems/find-bottom-left-tree-value/)

## Problem

Given the `root` of a binary tree, return the **leftmost value in the last row** of the tree.

**Example:**
```text
Input:  root = [1, 2, 3, 4, null, 5, 6, null, null, 7]
Output: 7
Explanation: The deepest level (depth 3) contains only node 7.
```

---

## Optimal Approach: Right-to-Left BFS Queue Traversal

### 1. Core Intuition

Standard left-to-right BFS pops the **bottom-right** node last. Simply flipping the child enqueue order to **Right first, then Left** (`q.push(curr->right)` before `q.push(curr->left)`) processes every level from right to left—guaranteeing that the **very last node popped from the queue** is the **leftmost node of the deepest row** without needing inner level-size loops or depth counters!

### 2. Optimal C++ Solution

```cpp
#include <queue>
using namespace std;

class Solution {
public:
    int findBottomLeftValue(TreeNode* root) {
        queue<TreeNode*> q;
        q.push(root);

        TreeNode* curr = root;
        while (!q.empty()) {
            curr = q.front();
            q.pop();

            if (curr->right) q.push(curr->right);
            if (curr->left) q.push(curr->left);
        }

        return curr->val;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [1, 2, 3, 4, null, 5, 6, null, null, 7]`

- Pop `1` $\rightarrow$ push `3`, `2`.
- Pop `3` $\rightarrow$ push `6`, `5`; Pop `2` $\rightarrow$ push `4`.
- Pop `6`, Pop `5` $\rightarrow$ push `7`; Pop `4`.
- Pop `7` $\rightarrow$ queue empties! `curr` is `7`.

**Final Output:** `7`

### 4. Why This Works

Every node on depth $d$ is popped before any node on depth $d + 1$, and within the final depth $D$, right-to-left ordering puts the leftmost node at the very tail of the queue.

### 5. Important Edge Cases

- **Deepest node is a right child (`[1, null, 2]`):** Queue pops `1`, then `2`, returning `2` (the problem asks for the leftmost node of the *last row*, not a left-child pointer).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Visits each node once. |
| **Space** | $O(n)$ | Queue holds at most one level of nodes ($O(n)$ worst-case width). |

> **Interview Pattern:** Right-to-Left Queue BFS (`push(right)`, `push(left)`). Reversing BFS enqueue order makes the last popped element the bottom-left node with zero depth bookkeeping.
