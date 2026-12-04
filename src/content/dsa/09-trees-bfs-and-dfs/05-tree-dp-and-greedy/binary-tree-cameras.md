---
title: Binary Tree Cameras
order: 50
subsection: Tree DP and Greedy Problems
difficulty: Hard
leetcode: https://leetcode.com/problems/binary-tree-cameras/
tags: [dsa, cpp, trees, tree-dp, greedy, dfs]
---

# LeetCode 968 — Binary Tree Cameras

**LeetCode:** [Binary Tree Cameras](https://leetcode.com/problems/binary-tree-cameras/)

## Problem

You are given the `root` of a binary tree. We install cameras on the tree nodes where each camera at a node can monitor **its parent, itself, and its immediate children**. Return the **minimum number of cameras** needed to monitor all nodes of the tree.

**Example:**
```text
Input:  root = [0, 0, null, 0, 0]
Output: 1
Explanation: Placing a single camera on the parent of the two leaves covers all 4 nodes.
```

---

## Optimal Approach: Greedy Bottom-Up 3-State Post-Order DFS

### 1. Core Intuition

Placing a camera on a leaf wastes its downward coverage; placing it on a leaf's **parent** covers the leaf, the parent, and the grandparent simultaneously!

Classify every node bottom-up into one of **3 states**:
- **`0` (`UNCOVERED`):** Not monitored yet; **requires** its parent to place a camera.
- **`1` (`HAS_CAMERA`):** Holds a camera (monitors itself, children, and parent).
- **`2` (`COVERED`):** Monitored by a child's camera, with no camera of its own (`nullptr` returns `2`).

**Greedy Transition at `node`:**
1. Recurse `left = dfs(node->left)` and `right = dfs(node->right)`.
2. If `left == 0 || right == 0`: at least one child is uncovered, so `node` **must** install a camera (`++cameras; return 1;`).
3. Else if `left == 1 || right == 1`: at least one child has a camera monitoring `node` (`return 2;`).
4. Else (`left == 2 && right == 2`): both children are covered without cameras, so leave `node` uncovered for its own parent to cover (`return 0;`).
5. After `dfs(root)` finishes, if `root` itself returned `0`, add one final camera (`++cameras`).

### 2. Optimal C++ Solution

```cpp
class Solution {
    static constexpr int UNCOVERED = 0;
    static constexpr int HAS_CAMERA = 1;
    static constexpr int COVERED = 2;

    int cameras = 0;

    int dfs(TreeNode* node) {
        if (!node) return COVERED;

        int left = dfs(node->left);
        int right = dfs(node->right);

        if (left == UNCOVERED || right == UNCOVERED) {
            ++cameras;
            return HAS_CAMERA;
        }

        if (left == HAS_CAMERA || right == HAS_CAMERA) {
            return COVERED;
        }

        return UNCOVERED;
    }

public:
    int minCameraCover(TreeNode* root) {
        cameras = 0;
        if (dfs(root) == UNCOVERED) {
            ++cameras;
        }
        return cameras;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [0, 0, null, 0, 0]`

- Both leaves receive `COVERED` (`2`) from null children $\rightarrow$ return `UNCOVERED` (`0`).
- Internal node (parent of leaves) sees `left == 0 || right == 0` $\rightarrow$ `cameras = 1`, returns `HAS_CAMERA` (`1`).
- Root sees `left == 1, right == 2` $\rightarrow$ returns `COVERED` (`2`).
- Top-level check sees `2 != UNCOVERED` $\rightarrow$ returns `1`.

**Final Output:** `1`

### 4. Why This Works

Deferring camera placement upward until a child is `UNCOVERED` dominates any placement lower in the subtree, achieving the provable minimum vertex dominating set on trees in one pass.

### 5. Important Edge Cases

- **Single-node tree (`[0]`):** `dfs(root)` returns `UNCOVERED` (`0`), triggering `if (dfs(root) == UNCOVERED) ++cameras;` $\rightarrow$ returns `1`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Visits every node once in post-order DFS. |
| **Space** | $O(H)$ | Recursion stack depth bounded by tree height $H$. |

> **Interview Pattern:** 3-State Greedy Tree Covering (`0 = Needs Cover`, `1 = Has Camera`, `2 = Covered`). Always check `UNCOVERED` children before `HAS_CAMERA` children so cameras are placed strictly when forced.
