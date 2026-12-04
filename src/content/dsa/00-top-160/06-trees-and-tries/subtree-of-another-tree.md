---
title: Subtree of Another Tree
order: 58
subsection: "Trees & Tries"
difficulty: Easy
leetcode: https://leetcode.com/problems/subtree-of-another-tree/
tags: [dsa, cpp, faang-160, trees, binary-tree, dfs]
---

# LeetCode 572 — Subtree of Another Tree

**LeetCode:** [Subtree of Another Tree](https://leetcode.com/problems/subtree-of-another-tree/)

## Problem

Given the roots of two binary trees `root` and `subRoot`, return `true` if there is a subtree of `root` with the **exact same structure and node values** as `subRoot`, and `false` otherwise. A subtree must include all descendants down to the leaves.

**Example:**
```text
Input:  root = [3, 4, 5, 1, 2], subRoot = [4, 1, 2]
Output: true
Explanation: The subtree rooted at node 4 in root matches subRoot identically.
```

---

## Optimal Approach: Root-Candidate DFS + Lockstep `isSameTree` Verification

### 1. Core Intuition

Every subtree of `root` is uniquely anchored at some node `curr` inside `root`:
1. If `subRoot == nullptr`, return `true`; if `root == nullptr`, return `false`.
2. At `root`, if `isSameTree(root, subRoot)` is `true`, return `true` immediately.
3. Otherwise recursively check `isSubtree(root->left, subRoot) || isSubtree(root->right, subRoot)`.

### 2. Optimal C++ Solution

```cpp
struct TreeNode {
    int val;
    TreeNode* left;
    TreeNode* right;
    TreeNode() : val(0), left(nullptr), right(nullptr) {}
    TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
    TreeNode(int x, TreeNode* left, TreeNode* right) : val(x), left(left), right(right) {}
};

class Solution {
    bool isSameTree(TreeNode* a, TreeNode* b) {
        if (a == nullptr && b == nullptr) return true;
        if (a == nullptr || b == nullptr || a->val != b->val) return false;
        return isSameTree(a->left, b->left) && isSameTree(a->right, b->right);
    }

public:
    bool isSubtree(TreeNode* root, TreeNode* subRoot) {
        if (subRoot == nullptr) return true;
        if (root == nullptr) return false;

        if (isSameTree(root, subRoot)) return true;
        return isSubtree(root->left, subRoot) || isSubtree(root->right, subRoot);
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [3, 4, 5, 1, 2, null, null, null, null, 0]`, `subRoot = [4, 1, 2]`

- At `3`: `3 != 4` $\rightarrow$ check left (`4`).
- At `4`: `isSameTree(4, 4)` checks `1 == 1` (true) and `2` (has child `0`) vs `2` (leaf) $\rightarrow$ `false`!
- Continues to `root->right` (`5`) and remaining descendants $\rightarrow$ none match $\rightarrow$ returns `false`.

**Final Output:** `false`

### 4. Why This Works

Checking `subRoot == nullptr` before `root == nullptr` properly handles empty subtrees, while `isSameTree` enforces that `subRoot` matches all the way down to null leaf pointers (not just a truncated prefix).

### 5. Important Edge Cases & Follow-Ups

- **Extra descendant under a matching prefix (`[3, 4, 5, 1, 2, null, null, null, null, 0]`):** Rejected because `isSameTree` requires `nullptr == nullptr` at leaf boundaries.
- **Follow-up — $O(N + M)$ linear-time optimization:** Serialize both trees using pre-order traversal with explicit null markers (`#`) and value delimiters (`^val`), then run **KMP / Z-algorithm** substring matching in $O(N + M)$ time.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(N \cdot M)$ | At most $N$ nodes in `root` invoke an $O(M)$ `isSameTree` check ($O(N + M)$ with serialization + KMP). |
| **Space** | $O(H)$ | Recursion stack bounded by the height $H$ of `root`. |

> **Interview Pattern:** Candidate-Anchor Search + Exact Structural Predicate (`isSameTree`). Mention Pre-Order Serialization + KMP to demonstrate $O(N + M)$ optimization mastery.
