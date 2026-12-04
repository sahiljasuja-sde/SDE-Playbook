---
title: Binary Tree Right Side View
order: 62
subsection: "Trees & Tries"
difficulty: Medium
leetcode: https://leetcode.com/problems/binary-tree-right-side-view/
tags: [dsa, cpp, faang-160, trees, binary-tree, dfs, bfs]
---

# LeetCode 199 — Binary Tree Right Side View

**LeetCode:** [Binary Tree Right Side View](https://leetcode.com/problems/binary-tree-right-side-view/)

## Problem

Given the `root` of a binary tree, imagine yourself standing on the **right side** of it and return the values of the nodes you can see ordered from **top to bottom**.

**Example:**
```text
Input:  root = [1, 2, 3, null, 5, null, 4]
Output: {1, 3, 4}
Explanation: At depth 0 we see 1, at depth 1 we see 3, and at depth 2 we see 4.
```

---

## Optimal Approach: Right-First Pre-Order DFS (`depth == view.size()`)

### 1. Core Intuition

At each depth `d` (`0, 1, 2, ...`), the visible node from the right side is the **rightmost** node existing at depth `d`:
1. Traverse the tree in **Root $\rightarrow$ Right $\rightarrow$ Left** order while passing `int depth`.
2. Because the right branch at any depth is always visited *before* the left branch at that same depth, the **very first time** the traversal reaches `depth == static_cast<int>(view.size())`, the current node is guaranteed to be the rightmost node at that depth—append `node->val` to `view`!

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

struct TreeNode {
    int val;
    TreeNode* left;
    TreeNode* right;
    TreeNode() : val(0), left(nullptr), right(nullptr) {}
    TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
    TreeNode(int x, TreeNode* left, TreeNode* right) : val(x), left(left), right(right) {}
};

class Solution {
    void dfs(TreeNode* node, int depth, vector<int>& view) {
        if (node == nullptr) return;

        if (depth == static_cast<int>(view.size())) {
            view.push_back(node->val);
        }

        dfs(node->right, depth + 1, view);
        dfs(node->left, depth + 1, view);
    }

public:
    vector<int> rightSideView(TreeNode* root) {
        vector<int> view;
        dfs(root, 0, view);
        return view;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [1, 2, 3, null, 5]` (note: `3` has no children, while `2` has right child `5`)

- `dfs(1, depth=0)`: `0 == view.size() (0)` $\rightarrow$ `view = {1}`.
- `dfs(3, depth=1)`: `1 == view.size() (1)` $\rightarrow$ `view = {1, 3}`. `3` has no children.
- `dfs(2, depth=1)`: `1 != view.size() (2)` $\rightarrow$ skipped (already covered by `3`).
- `dfs(5, depth=2)`: `2 == view.size() (2)` $\rightarrow$ `view = {1, 3, 5}`!

**Final Output:** `{1, 3, 5}`

### 4. Why This Works

Even when the right subtree terminates early (like node `3` above), exploring `node->left` afterward still discovers deeper nodes at `depth == 2` (`5`) when `view.size()` is still `2`.

### 5. Important Edge Cases & Follow-Ups

- **Left-leaning deep branch (`[1, 2, null, 3]`):** Properly outputs `{1, 2, 3}` (never blindly follow only `root->right` pointers!).
- **Follow-up — BFS alternative:** Run level-order BFS (LC 102) and record `curr->val` when `i == levelSize - 1` ($O(n)$ time, $O(w)$ queue space).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Visits every node in the tree once. |
| **Space** | $O(h)$ | Recursion stack uses $O(h)$ auxiliary space ($O(\log n)$ on balanced trees, improving over BFS's $O(n)$ width queue). |

> **Interview Pattern:** Right-First Depth-First First-Arrival (`if (depth == view.size()) view.push_back(node->val)`). Never mistake "right side view" for walking only `curr = curr->right` pointers.
