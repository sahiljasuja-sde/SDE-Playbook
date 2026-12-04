---
title: Search in a Binary Search Tree
order: 35
subsection: Search and Order Statistics
difficulty: Easy
leetcode: https://leetcode.com/problems/search-in-a-binary-search-tree/
tags: [dsa, cpp, trees, bst, iterative]
---

# LeetCode 700 — Search in a Binary Search Tree

**LeetCode:** [Search in a Binary Search Tree](https://leetcode.com/problems/search-in-a-binary-search-tree/)

## Problem

You are given the `root` of a Binary Search Tree (BST) and an integer `val`. Find the node in the BST whose value equals `val` and return the subtree rooted with that node. If such a node does not exist, return `nullptr`.

**Example:**
```text
Input:  root = [4, 2, 7, 1, 3], val = 2
Output: [2, 1, 3]
Explanation: 2 < 4 moves left to node 2, which matches target val = 2.
```

---

## Optimal Approach: $O(1)$-Space Iterative Binary Search Descent

### 1. Core Intuition

At any node `curr`, the BST ordering invariant partitions all remaining keys:
- If `curr->val == val`, return `curr`.
- If `val < curr->val`, `val` cannot exist in `curr->right` $\rightarrow$ step `curr = curr->left`.
- If `val > curr->val`, `val` cannot exist in `curr->left` $\rightarrow$ step `curr = curr->right`.

### 2. Optimal C++ Solution

```cpp
class Solution {
public:
    TreeNode* searchBST(TreeNode* root, int val) {
        TreeNode* curr = root;
        while (curr && curr->val != val) {
            curr = (val < curr->val) ? curr->left : curr->right;
        }
        return curr;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [4, 2, 7, 1, 3]`, `val = 2`

- `curr = 4`: `2 < 4` $\rightarrow$ `curr = 2`.
- `curr = 2`: `curr->val == 2` $\rightarrow$ loop exits, returns node `2`.

**Final Output:** `[2, 1, 3]`

### 4. Why This Works

Eliminates an entire subtree on every comparison while eliminating call-stack allocation via tail-loop iteration.

### 5. Important Edge Cases

- **Target absent (`val = 5`):** `curr` walks `4 -> 7 -> nullptr` and returns `nullptr`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(H)$ | Visits at most one node per tree level ($O(\log n)$ balanced, $O(n)$ skewed). |
| **Space** | $O(1)$ | Single cursor pointer with zero recursion overhead. |

> **Interview Pattern:** Tail-Iterative BST Search (`curr = val < curr->val ? curr->left : curr->right`).
