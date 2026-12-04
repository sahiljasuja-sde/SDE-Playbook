---
title: Flatten Binary Tree to Linked List
order: 65
subsection: Tree Transformations and Boundaries
difficulty: Medium
leetcode: https://leetcode.com/problems/flatten-binary-tree-to-linked-list/
tags: [dsa, cpp, trees, linked-list, morris-traversal]
---

# LeetCode 114 — Flatten Binary Tree to Linked List

**LeetCode:** [Flatten Binary Tree to Linked List](https://leetcode.com/problems/flatten-binary-tree-to-linked-list/)

## Problem Overview

Rearrange a binary tree **in-place** into a right-skewed chain using existing `TreeNode` pointers so that the sequence of nodes along `.right` matches the tree's **pre-order traversal**, with every `.left` pointer set to `nullptr`.

**Example:**
```text
Input:  root = [1, 2, 5, 3, 4, null, 6]
Output: [1, null, 2, null, 3, null, 4, null, 5, null, 6]
Explanation: Pre-order sequence is 1 -> 2 -> 3 -> 4 -> 5 -> 6 linked strictly via right pointers.
```

---

## Optimal Approach: $O(1)$-Space Morris-Style Predecessor Rewiring

### 1. Core Intuition

In pre-order traversal (`Root -> Left -> Right`), the node visited immediately before `curr->right` is the **rightmost node of `curr->left`**. We can splice subtrees in-place without recursion or an explicit stack:
1. Maintain cursor `curr = root`.
2. Whenever `curr->left != nullptr`:
   - Walk down the right spine of `curr->left` to locate its rightmost node `pred`.
   - Attach `pred->right = curr->right` so the original right subtree follows the entire left subtree.
   - Move `curr->right = curr->left` and null out `curr->left = nullptr`.
3. Advance `curr = curr->right` and repeat until `curr == nullptr`.

### 2. Optimal C++ Solution

```cpp
class Solution {
public:
    void flatten(TreeNode* root) {
        TreeNode* curr = root;

        while (curr) {
            if (curr->left) {
                TreeNode* pred = curr->left;
                while (pred->right) {
                    pred = pred->right;
                }

                pred->right = curr->right;
                curr->right = curr->left;
                curr->left = nullptr;
            }
            curr = curr->right;
        }
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [1, 2, 5, 3, 4, null, 6]`

- `curr = 1`: `1->left` is `2`; rightmost node in `2`'s subtree is `4`.
  - Wire `4->right = 5`, set `1->right = 2`, `1->left = nullptr`.
  - Advance `curr = 2`.
- `curr = 2`: `2->left` is `3`; rightmost node is `3`.
  - Wire `3->right = 4`, set `2->right = 3`, `2->left = nullptr`.
  - Advance `curr = 3`.
- Nodes `3, 4, 5, 6` have `left == nullptr`, so `curr` walks cleanly to the end.

**Final Output:** `1 -> 2 -> 3 -> 4 -> 5 -> 6`

### 4. Why This Works

Each right-spine traversal visits nodes that will never be traversed again as left-subtree predecessors, bounding total pointer steps across the entire loop to $O(n)$ with zero auxiliary memory.

### 5. Important Edge Cases

- **Empty tree (`nullptr`) or single node (`[1]`):** Loop terminates immediately with no pointer mutations.
- **Already right-skewed tree:** `curr->left` is always `nullptr`, performing a single $O(n)$ pass.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Each node is visited by `curr` once and traversed by `pred` at most once. |
| **Space** | $O(1)$ | Rewires pointers strictly in-place without recursion or a stack. |

> **Interview Pattern:** Morris Predecessor Splicing (`pred->right = curr->right; curr->right = curr->left; curr->left = nullptr;`). Achieves true $O(1)$ auxiliary space on in-place tree linearizations.
