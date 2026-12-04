---
title: Path Sum II
order: 18
subsection: Paths and Ancestors
difficulty: Medium
leetcode: https://leetcode.com/problems/path-sum-ii/
tags: [dsa, cpp, trees, dfs, backtracking]
---

# LeetCode 113 — Path Sum II

**LeetCode:** [Path Sum II](https://leetcode.com/problems/path-sum-ii/)

## Problem

Given the `root` of a binary tree and an integer `targetSum`, return **all root-to-leaf paths** where the sum of the node values in the path equals `targetSum`.

**Example:**
```text
Input:  root = [5, 4, 8, 11, null, 13, 4, 7, 2, null, null, 5, 1], targetSum = 22
Output: {{5, 4, 11, 2}, {5, 8, 4, 5}}
Explanation: Both root-to-leaf paths sum to 22.
```

---

## Optimal Approach: Pre-Order DFS with Shared Path Vector Backtracking

### 1. Core Intuition

Instead of copying a `vector<int>` on every recursive call ($O(n^2)$ allocations), maintain a single mutable `vector<int> path` by reference:
1. Push `node->val` onto `path` and subtract `node->val` from `rem`.
2. If `!node->left && !node->right && rem == 0`, snapshot `res.push_back(path)`.
3. Recurse into `node->left` and `node->right`.
4. **Backtrack:** `path.pop_back()` before returning to the parent so sibling branches see a clean state.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
    void dfs(TreeNode* node, long long rem, vector<int>& path, vector<vector<int>>& res) {
        if (!node) return;

        path.push_back(node->val);
        rem -= node->val;

        if (!node->left && !node->right && rem == 0) {
            res.push_back(path);
        } else {
            dfs(node->left, rem, path, res);
            dfs(node->right, rem, path, res);
        }

        path.pop_back();
    }

public:
    vector<vector<int>> pathSum(TreeNode* root, int targetSum) {
        vector<vector<int>> res;
        vector<int> path;
        dfs(root, targetSum, path, res);
        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [5, 4, 8, 11, null, 13, 4, 7, 2, null, null, 5, 1]`, `targetSum = 22`

- `path = {5, 4, 11, 7}` (`rem = -5`) $\rightarrow$ pop `7`.
- `path = {5, 4, 11, 2}` (`rem = 0`, leaf) $\rightarrow$ `res.push_back({5, 4, 11, 2})` $\rightarrow$ pop `2, 11, 4`.
- `path = {5, 8, 13}` (`rem = -4`) $\rightarrow$ pop `13`.
- `path = {5, 8, 4, 5}` (`rem = 0`, leaf) $\rightarrow$ `res.push_back({5, 8, 4, 5})` $\rightarrow$ pop `5, 4, 8, 5`.

**Final Output:** `{{5, 4, 11, 2}, {5, 8, 4, 5}}`

### 4. Why This Works

Mutating a single `path` buffer and popping on exit keeps auxiliary working memory at $O(H)$ while still exploring every branch completely.

### 5. Important Edge Cases

- **Negative node values (`root = [-2, null, -3]`, `targetSum = -5`):** Never prune early when `rem < 0`, because negative values further down can restore `rem` back to `0`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n^2)$ worst-case | $O(n)$ traversal plus $O(H)$ copy per valid leaf (up to $n / 2$ leaves of depth $n / 2$). |
| **Space** | $O(H)$ | Auxiliary recursion stack and `path` vector (excluding output `res`). |

> **Interview Pattern:** Push-Recurse-Pop Tree Backtracking. Pass `vector<int>& path` by reference, copy only at valid leaves, and always `pop_back()` before returning.
