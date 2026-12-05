---
title: Step-By-Step Directions From a Binary Tree Node to Another
order: 31
subsection: Paths and Ancestors
difficulty: Medium
leetcode: https://leetcode.com/problems/step-by-step-directions-from-a-binary-tree-node-to-another/
tags: [dsa, cpp, trees, dfs, backtracking, lca]
---

# LeetCode 2096 — Step-By-Step Directions From a Binary Tree Node to Another

**LeetCode:** [Step-By-Step Directions From a Binary Tree Node to Another](https://leetcode.com/problems/step-by-step-directions-from-a-binary-tree-node-to-another/)

## Problem

You are given the `root` of a binary tree with `n` nodes uniquely valued from `1` to `n`, along with `startValue` and `destValue`. Return the **shortest path** from `startValue` to `destValue` as a string consisting of `'L'` (go to left child), `'R'` (go to right child), and `'U'` (go to parent).

**Example:**
```text
Input:  root = [5, 1, 2, 3, null, 6, 4], startValue = 3, destValue = 6
Output: "UURL"
Explanation: Path goes 3 -> 1 ('U') -> 5 ('U') -> 2 ('R') -> 6 ('L').
```

---

## Optimal Approach: Root-to-Target Path Backtracking + Common-Prefix LCA Stripping

### 1. Core Intuition

The shortest path between `startValue` and `destValue` always climbs up from `startValue` to their **Lowest Common Ancestor (LCA)** using `'U'` moves, then descends from the LCA to `destValue` using `'L'`/`'R'` moves.

Instead of explicitly computing the LCA node first:
1. Build the root-to-node direction string `startPath` for `startValue` and `destPath` for `destValue` using backtracking DFS (`push_back('L')` / `push_back('R')`, `pop_back()` on backtrack).
2. Find the longest matching prefix length `i` where `startPath[i] == destPath[i]`—that exact prefix represents the shared path from `root` down to `LCA(startValue, destValue)`!
3. Every remaining character in `startPath[i..]` becomes `'U'`, followed by `destPath.substr(i)`.

### 2. Optimal C++ Solution

```cpp
#include <string>
using namespace std;

class Solution {
    bool findPath(TreeNode* node, int target, string& path) {
        if (!node) return false;
        if (node->val == target) return true;

        path.push_back('L');
        if (findPath(node->left, target, path)) return true;
        path.pop_back();

        path.push_back('R');
        if (findPath(node->right, target, path)) return true;
        path.pop_back();

        return false;
    }

public:
    string getDirections(TreeNode* root, int startValue, int destValue) {
        string startPath, destPath;
        findPath(root, startValue, startPath);
        findPath(root, destValue, destPath);

        size_t i = 0;
        while (i < startPath.size() && i < destPath.size() &&
               startPath[i] == destPath[i]) {
            ++i;
        }

        return string(startPath.size() - i, 'U') + destPath.substr(i);
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [5, 1, 2, 3, null, 6, 4]`, `startValue = 3`, `destValue = 6`

1. `findPath(root, 3)` $\rightarrow$ `startPath = "LL"`.
2. `findPath(root, 6)` $\rightarrow$ `destPath = "RL"`.
3. Common prefix length `i = 0` (`'L' != 'R'`, so LCA is root `5`).
4. `string(2 - 0, 'U') + destPath.substr(0)` = `"UU" + "RL"` = `"UURL"`.

**Final Output:** `"UURL"`

### 4. Why This Works

Stripping the longest shared prefix of `root -> start` and `root -> dest` locates their LCA implicitly in $O(H)$ without extra parent pointers or a separate LCA pass.

### 5. Important Edge Cases

- **`startValue` is an ancestor of `destValue` (`start = 2, dest = 6`):** `startPath = "R"`, `destPath = "RL"`, `i = 1`, returns `string(0, 'U') + "L" = "L"`.
- **`destValue` is an ancestor of `startValue` (`start = 6, dest = 2`):** `startPath = "RL"`, `destPath = "R"`, `i = 1`, returns `"U" + "" = "U"`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Two backtracking DFS passes over the tree plus $O(H)$ string construction. |
| **Space** | $O(H)$ | Recursion stack and direction strings bounded by tree height $H$. |

> **Interview Pattern:** Root-to-Node Path Prefix Stripping. When you need the actual path between two tree nodes, record `root -> u` and `root -> v` and strip their shared prefix to cancel out ancestors above the LCA.
