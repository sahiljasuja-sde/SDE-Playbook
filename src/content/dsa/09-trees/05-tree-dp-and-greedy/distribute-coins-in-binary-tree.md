---
title: Distribute Coins in Binary Tree
order: 52
subsection: Tree DP and Greedy Problems
difficulty: Medium
leetcode: https://leetcode.com/problems/distribute-coins-in-binary-tree/
tags: [dsa, cpp, trees, tree-dp, dfs, greedy]
---

# LeetCode 979 — Distribute Coins in Binary Tree

**LeetCode:** [Distribute Coins in Binary Tree](https://leetcode.com/problems/distribute-coins-in-binary-tree/)

## Problem

You are given the `root` of a binary tree with `n` nodes where each `node` has `node->val` coins, and there are `n` coins in total across the whole tree. In one move, you may move **one coin** between two adjacent nodes. Return the **minimum number of moves** required to make every node have **exactly one coin**.

**Example:**
```text
Input:  root = [3, 0, 0]
Output: 2
Explanation: Move 1 coin from root to left child and 1 coin from root to right child (2 moves).
```

---

## Optimal Approach: Post-Order Edge-Flow Conservation (`moves += abs(leftBal) + abs(rightBal)`)

### 1. Core Intuition

Focus on **tree edges** rather than individual coin paths:
- Every subtree rooted at `node` needs `1` coin per node. Define `balance(node)` as the **net excess (if `> 0`) or deficit (if `< 0`)** of coins inside `node`'s subtree:
  $$\text{balance}(\text{node}) = (\text{node}\rightarrow\text{val} - 1) + \text{balance}(\text{left}) + \text{balance}(\text{right})$$
- Because the unique edge connecting `node` to its parent is the **only bridge** between `node`'s subtree and the rest of the tree, `abs(balance(node))` coins **must** cross that edge (either upward if positive, or downward if negative).
- Summing `abs(leftBal) + abs(rightBal)` across every node counts every single-edge coin step exactly once!

### 2. Optimal C++ Solution

```cpp
#include <cstdlib>
using namespace std;

class Solution {
    int moves = 0;

    int dfs(TreeNode* node) {
        if (!node) return 0;

        int leftBal = dfs(node->left);
        int rightBal = dfs(node->right);

        moves += abs(leftBal) + abs(rightBal);
        return (node->val - 1) + leftBal + rightBal;
    }

public:
    int distributeCoins(TreeNode* root) {
        moves = 0;
        dfs(root);
        return moves;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [0, 3, 0]`

- Left child `3`: `leftBal = 0, rightBal = 0`, returns `(3 - 1) = +2` (2 excess coins must flow up to root).
- Right child `0`: `leftBal = 0, rightBal = 0`, returns `(0 - 1) = -1` (1 coin must flow down from root).
- Root `0`: `moves += |+2| + |-1| = 3`, returns `(0 - 1) + 2 - 1 = 0`.

**Final Output:** `3`

### 4. Why This Works

Because a tree has no cycles, flow conservation uniquely forces `|excess(subtree)|` units of flow across each parent-child edge, eliminating any need to simulate individual coin moves.

### 5. Important Edge Cases

- **Already balanced (`[1, 1, 1]`):** Every subtree returns `0`, yielding `0` moves.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single post-order DFS visiting each node once. |
| **Space** | $O(H)$ | Recursion stack depth bounded by tree height $H$. |

> **Interview Pattern:** Subtree Flow Conservation (`moves += abs(leftExcess) + abs(rightExcess)`). Whenever redistributing unit resources across a tree, count edge crossings via net subtree surplus/deficit.
