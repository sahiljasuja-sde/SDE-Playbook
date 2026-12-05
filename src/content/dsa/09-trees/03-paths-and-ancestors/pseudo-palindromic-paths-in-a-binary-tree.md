---
title: Pseudo-Palindromic Paths in a Binary Tree
order: 23
subsection: Paths and Ancestors
difficulty: Medium
leetcode: https://leetcode.com/problems/pseudo-palindromic-paths-in-a-binary-tree/
tags: [dsa, cpp, trees, dfs, bit-manipulation]
---

# LeetCode 1457 — Pseudo-Palindromic Paths in a Binary Tree

**LeetCode:** [Pseudo-Palindromic Paths in a Binary Tree](https://leetcode.com/problems/pseudo-palindromic-paths-in-a-binary-tree/)

## Problem

Given a binary tree where node values are digits from `1` to `9`, a root-to-leaf path is **pseudo-palindromic** if at least one permutation of the node values in the path is a palindrome. Return the number of pseudo-palindromic paths going from the root node to leaf nodes.

**Example:**
```text
Input:  root = [2, 3, 1, 3, 1, null, 1]
Output: 2
Explanation: Paths {2, 3, 3} -> {3, 2, 3} and {2, 1, 1} -> {1, 2, 1} can rearrange into palindromes.
```

---

## Optimal Approach: Top-Down Parity Bitmask XOR (`mask ^= (1 << val)`)

### 1. Core Intuition

A multiset of digits can form a palindrome **if and only if at most one digit has an odd frequency**:
1. Since digits lie in `1..9`, represent the odd/even parity of all 9 digits using a single 10-bit integer `mask` (`bit d == 1` iff digit `d` has appeared an odd number of times along the current root-to-node path).
2. At each node, toggle bit `node->val` via `mask ^= (1 << node->val)`.
3. At a leaf (`!node->left && !node->right`), `mask` has **at most one set bit** iff `mask == 0` or `mask` is a power of two—checked in $O(1)$ by **`(mask & (mask - 1)) == 0`**!
4. Passing `mask` by value automatically backtracks parity when returning from recursive calls!

### 2. Optimal C++ Solution

```cpp
class Solution {
    int dfs(TreeNode* node, int mask) {
        if (!node) return 0;

        mask ^= (1 << node->val);
        if (!node->left && !node->right) {
            return (mask & (mask - 1)) == 0 ? 1 : 0;
        }

        return dfs(node->left, mask) + dfs(node->right, mask);
    }

public:
    int pseudoPalindromicPaths(TreeNode* root) {
        return dfs(root, 0);
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [2, 3, 1, 3, 1, null, 1]`

- Root `2`: `mask = 0b0100`.
- Left `3`: `mask = 0b1100`:
  - Leaf `3`: `mask = 0b0100` (`4 & 3 == 0` $\rightarrow$ `+1`).
  - Leaf `1`: `mask = 0b1110` (`14 & 13 != 0` $\rightarrow$ `+0`).
- Right `1`: `mask = 0b0110`:
  - Leaf `1`: `mask = 0b0100` (`4 & 3 == 0` $\rightarrow$ `+1`).

**Final Output:** `2`

### 4. Why This Works

Replacing a 10-element frequency array with a single 32-bit `int` passed by value gives $O(1)$ state copying, $O(1)$ toggling, and $O(1)$ palindrome-permutation validation.

### 5. Important Edge Cases

- **Even-length path where all digits have even counts (`[2, 2]`):** `mask = 0`, and `(0 & -1) == 0` evaluates to `true` (`1` path).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single DFS pass with $O(1)$ bitmask operations per node. |
| **Space** | $O(H)$ | Recursion stack depth bounded by tree height $H$. |

> **Interview Pattern:** Parity Bitmask + Brian Kernighan's Power-of-Two Check (`(mask & (mask - 1)) == 0`). Compress small-alphabet odd/even frequencies into an `int` bitmask passed by value.
