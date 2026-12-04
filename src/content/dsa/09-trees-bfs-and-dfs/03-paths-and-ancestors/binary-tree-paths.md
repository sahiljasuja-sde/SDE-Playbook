---
title: Binary Tree Paths
order: 21
subsection: Paths and Ancestors
difficulty: Easy
leetcode: https://leetcode.com/problems/binary-tree-paths/
tags: [dsa, cpp, trees, dfs, backtracking, string]
---

# LeetCode 257 — Binary Tree Paths

**LeetCode:** [Binary Tree Paths](https://leetcode.com/problems/binary-tree-paths/)

## Problem

Given the `root` of a binary tree, return **all root-to-leaf paths** in any order formatted as `"v1->v2->...->vk"`.

**Example:**
```text
Input:  root = [1, 2, 3, null, 5]
Output: {"1->2->5", "1->3"}
Explanation: The two root-to-leaf paths are 1 -> 2 -> 5 and 1 -> 3.
```

---

## Optimal Approach: Pre-Order DFS with In-Place `std::string` Length Backtracking

### 1. Core Intuition

Maintain a single mutable `std::string path` across recursive calls:
1. Save `size_t prevLen = path.size()`.
2. If `!path.empty()`, append `"->"`; then append `to_string(node->val)`.
3. If `!node->left && !node->right`, push `path` into `res`.
4. Otherwise recurse into `node->left` and `node->right`.
5. Restore `path.resize(prevLen)` on return.

### 2. Optimal C++ Solution

```cpp
#include <string>
#include <vector>
using namespace std;

class Solution {
    void dfs(TreeNode* node, string& path, vector<string>& res) {
        if (!node) return;

        size_t prevLen = path.size();
        if (!path.empty()) {
            path += "->";
        }
        path += to_string(node->val);

        if (!node->left && !node->right) {
            res.push_back(path);
        } else {
            dfs(node->left, path, res);
            dfs(node->right, path, res);
        }

        path.resize(prevLen);
    }

public:
    vector<string> binaryTreePaths(TreeNode* root) {
        vector<string> res;
        string path;
        dfs(root, path, res);
        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [1, 2, 3, null, 5]`

- Node `1`: `prevLen = 0`, `path = "1"`.
- Node `2`: `prevLen = 1`, `path = "1->2"`.
- Node `5` (leaf): `prevLen = 4`, `path = "1->2->5"` $\rightarrow$ `res.push_back("1->2->5")` $\rightarrow$ `path.resize(4)` (`"1->2"`).
- Return from `2` $\rightarrow$ `path.resize(1)` (`"1"`).
- Node `3` (leaf): `prevLen = 1`, `path = "1->3"` $\rightarrow$ `res.push_back("1->3")` $\rightarrow$ `path.resize(1)`.

**Final Output:** `{"1->2->5", "1->3"}`

### 4. Why This Works

Restoring `path.resize(prevLen)` shrinks the `std::string` in $O(1)$ without reallocating its buffer, avoiding $O(n^2)$ temporary string copies on internal nodes.

### 5. Important Edge Cases

- **Negative node values (`[-100]`):** `to_string(-100)` formats multi-digit negative numbers directly as `"-100"`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \cdot H)$ | $O(n)$ tree traversal plus $O(H)$ string copy per leaf path. |
| **Space** | $O(H)$ | Auxiliary recursion stack and working `path` string (excluding output `res`). |

> **Interview Pattern:** `string::resize(prevLen)` Backtracking. Snapshot `path.size()` before appending and call `path.resize(prevLen)` on exit for zero-allocation string backtracking.
