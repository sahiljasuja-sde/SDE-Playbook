---
title: Kth Smallest Element in a BST
order: 34
subsection: Search and Order Statistics
difficulty: Medium
leetcode: https://leetcode.com/problems/kth-smallest-element-in-a-bst/
tags: [dsa, cpp, trees, bst, stack, inorder]
---

# LeetCode 230 — Kth Smallest Element in a BST

**LeetCode:** [Kth Smallest Element in a BST](https://leetcode.com/problems/kth-smallest-element-in-a-bst/)

## Problem

Given the `root` of a Binary Search Tree and an integer `k` (`1`-indexed), return the **`k`-th smallest value** among all node values in the tree.

**Example:**
```text
Input:  root = [5, 3, 6, 2, 4, null, null, 1], k = 3
Output: 3
Explanation: Inorder sequence is {1, 2, 3, 4, 5, 6}; the 3rd element is 3.
```

---

## Optimal Approach: Iterative Inorder Left-Spine Stack with Early Exit

### 1. Core Intuition

An inorder traversal (`Left -> Root -> Right`) of a BST visits elements in **strictly ascending order**. Using an explicit stack instead of full recursion allows us to **halt immediately** on the `k`-th pop without visiting the remaining $n - k$ nodes:
1. Drill down `curr = curr->left`, pushing every ancestor onto `st`.
2. Pop `curr = st.top()`; decrement `--k`. If `k == 0`, return `curr->val` immediately!
3. Step `curr = curr->right` and repeat.

### 2. Optimal C++ Solution

```cpp
#include <stack>
using namespace std;

class Solution {
public:
    int kthSmallest(TreeNode* root, int k) {
        stack<TreeNode*> st;
        TreeNode* curr = root;

        while (curr || !st.empty()) {
            while (curr) {
                st.push(curr);
                curr = curr->left;
            }

            curr = st.top();
            st.pop();

            if (--k == 0) {
                return curr->val;
            }

            curr = curr->right;
        }

        return -1;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [5, 3, 6, 2, 4, null, null, 1]`, `k = 3`

- Drill left: `st = [5, 3, 2, 1]`.
- Pop `1`: `k` becomes `2`, `curr = nullptr`.
- Pop `2`: `k` becomes `1`, `curr = nullptr`.
- Pop `3`: `k` becomes `0` $\rightarrow$ immediately returns `3` (never visits `4`, `5`, or `6`).

**Final Output:** `3`

### 4. Why This Works

Because each stack pop advances to the next strictly larger key in the BST, the `k`-th pop is guaranteed to be the `k`-th smallest element in $O(H + k)$ time.

### 5. Important Edge Cases

- **`k == 1` (minimum element):** Drills down the leftmost spine and returns on the very first pop.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(H + k)$ | Descends $H$ levels to the minimum element, then pops $k$ elements before halting. |
| **Space** | $O(H)$ | Stack stores at most $H$ ancestors along the active spine. |

> **Interview Pattern:** Early-Exit Iterative Inorder Stack. Prefer an iterative stack over full-tree recursion whenever stopping at the `k`-th sorted BST element.
