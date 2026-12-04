---
title: Binary Tree Cameras
order: 1096
difficulty: Hard
leetcode: https://leetcode.com/problems/binary-tree-cameras/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, tree-dp, greedy, dfs]
subsection: "Dynamic Programming - Trees and DAG DP"
---

# LeetCode 968 — Binary Tree Cameras

**LeetCode:** [Binary Tree Cameras](https://leetcode.com/problems/binary-tree-cameras/)

## Problem

You are given the `root` of a binary tree. We install cameras on the tree nodes where each camera at a node can monitor its parent, itself, and its immediate children. Return *the minimum number of cameras needed to monitor all nodes of the tree*.

**Example:**
```text
Input:  root = [0, 0, null, 0, 0]
Output: 1
Explanation: Placing 1 camera on the left child of root monitors the root and both leaves.
```

---

## Optimal Approach: 3-State Bottom-Up Covering Tree DP ($O(N)$)

### 1. Core Intuition

Placing a camera at a parent always covers strictly more nodes than placing it at a leaf (parent covers itself, its children, and its own parent, whereas a leaf has no children). Classify every node bottom-up into **one of 3 states**:
- **`0` (`UNCOVERED`):** Node is not yet monitored and relies on its **parent** to place a camera.
- **`1` (`HAS_CAMERA`):** A camera is installed at this node (monitors parent, self, and children).
- **`2` (`COVERED`):** Node is already monitored by at least one child's camera (or is `nullptr`), and has no camera itself.

Evaluate postorder transitions at `node`:
1. **`node == nullptr`:** Trivially covered without needing a camera $\rightarrow$ return `2`.
2. **Either child is `UNCOVERED` (`l == 0 || r == 0`):** This node **must** install a camera (`++cameras`) to rescue its uncovered child $\rightarrow$ return `1`.
3. **Either child `HAS_CAMERA` (`l == 1 || r == 1`):** This node is automatically monitored by its child $\rightarrow$ return `2`.
4. **Both children are `COVERED` (`l == 2 && r == 2`):** Do **not** place a camera here yet—defer coverage one level higher to `node`'s parent $\rightarrow$ return `0`.
5. Finally, if `dfs(root) == 0`, the root has no parent to rescue it $\rightarrow$ increment `++cameras`.

### 2. Optimal C++ Solution

```cpp
using namespace std;

class Solution {
    int cameras = 0;

    // States: 0 = uncovered, 1 = has camera, 2 = covered without camera
    int dfs(TreeNode* node) {
        if (node == nullptr) {
            return 2;
        }

        int leftState = dfs(node->left);
        int rightState = dfs(node->right);

        if (leftState == 0 || rightState == 0) {
            ++cameras;
            return 1;
        }

        if (leftState == 1 || rightState == 1) {
            return 2;
        }

        return 0;
    }

public:
    int minCameraCover(TreeNode* root) {
        if (dfs(root) == 0) {
            ++cameras;
        }
        return cameras;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [0, 0, null, 0, 0]`

- Left-left leaf: `l = 2, r = 2` $\rightarrow$ returns `0` (`UNCOVERED`).
- Left-right leaf: `l = 2, r = 2` $\rightarrow$ returns `0` (`UNCOVERED`).
- Left child of root: sees `l == 0 || r == 0` $\rightarrow$ `++cameras` (`cameras = 1`), returns `1` (`HAS_CAMERA`).
- Right child (`nullptr`): returns `2` (`COVERED`).
- Root: sees `l == 1` $\rightarrow$ returns `2` (`COVERED`).
- Root state is `2 != 0` $\rightarrow$ returns `1`.

**Final Output:** `1`

### 4. Why This Works

Every leaf receives state `0`, forcing every parent of a leaf to take state `1` (`HAS_CAMERA`)—an exact greedy-DP dominance property on trees since covering a leaf from its parent dominates covering it from itself.

### 5. Important Edge Cases & Follow-Ups

- **Single-node tree (`root = [0]`):** `dfs(root)` returns `0`, triggering `if (dfs(root) == 0) ++cameras` to return `1`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(N)$ | Visits every tree node once in postorder. |
| **Space** | $O(H)$ | Recursion stack bounded by tree height $H$. |

> **Interview Pattern:** 3-State Tree Domination (`0: NeedsParent`, `1: PlacedHere`, `2: CoveredByChild`). Always check `if (dfs(root) == 0)` at the root after recursion completes.
