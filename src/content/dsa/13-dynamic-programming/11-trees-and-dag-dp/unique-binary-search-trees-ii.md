---
title: Unique Binary Search Trees II
order: 1095
difficulty: Medium
leetcode: https://leetcode.com/problems/unique-binary-search-trees-ii/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, tree-dp, memoization, bst]
subsection: "Dynamic Programming - Trees and DAG DP"
---

# LeetCode 95 — Unique Binary Search Trees II

**LeetCode:** [Unique Binary Search Trees II](https://leetcode.com/problems/unique-binary-search-trees-ii/)

## Problem

Given an integer `n`, return *all the structurally unique **BST'**s (binary search trees), which has exactly `n` nodes of unique values from `1` to `n`*. Return the answer in **any order**.

**Example:**
```text
Input:  n = 3
Output: {{1,null,2,null,3}, {1,null,3,2}, {2,1,3}, {3,1,null,null,2}, {3,2,null,1}}
```

---

## Optimal Approach: Value-Interval Memoized Tree Construction ($O(n \cdot C_n)$)

### 1. Core Intuition

Unlike LC 96 (which only counts shapes), constructing actual trees requires preserving exact node values across `[lo, hi]`. Define `build(lo, hi)` returning a `vector<TreeNode*>` of all valid BST roots built from values `{lo, ..., hi}`:
- **Base case (`lo > hi`):** Return `{nullptr}` so empty subtrees pair seamlessly inside nested loops.
- **Memoization (`memo[lo][hi]`):** Because `1 <= lo <= hi <= n <= 8`, caching `vector<TreeNode*>` in a `9 x 9` table prevents recomputing identical value sub-ranges `[lo, hi]` across different parent roots!
- **Cartesian combination:** For every `rootVal` in `[lo, hi]`, pair every `leftSub` in `build(lo, rootVal - 1)` with every `rightSub` in `build(rootVal + 1, hi)` under `new TreeNode(rootVal, leftSub, rightSub)`.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
    vector<TreeNode*> memo[9][9];

    vector<TreeNode*> build(int lo, int hi) {
        if (lo > hi) {
            return {nullptr};
        }
        if (!memo[lo][hi].empty()) {
            return memo[lo][hi];
        }

        vector<TreeNode*> trees;
        for (int rootVal = lo; rootVal <= hi; ++rootVal) {
            vector<TreeNode*> leftTrees = build(lo, rootVal - 1);
            vector<TreeNode*> rightTrees = build(rootVal + 1, hi);

            for (TreeNode* leftSub : leftTrees) {
                for (TreeNode* rightSub : rightTrees) {
                    trees.push_back(new TreeNode(rootVal, leftSub, rightSub));
                }
            }
        }

        return memo[lo][hi] = trees;
    }

public:
    vector<TreeNode*> generateTrees(int n) {
        return build(1, n);
    }
};
```

### 3. Detailed Dry Run

**Input:** `n = 3`

- `build(1, 3)` iterates `rootVal = 1, 2, 3`:
  - `rootVal = 1`: `build(1, 0) = {nullptr}`, `build(2, 3)` yields 2 trees (`2->3` and `3->2`) $\rightarrow$ 2 trees rooted at `1`.
  - `rootVal = 2`: `build(1, 1) = {1}`, `build(3, 3) = {3}` $\rightarrow$ 1 tree (`2` with children `1, 3`).
  - `rootVal = 3`: `build(1, 2)` yields 2 trees (`1->2` and `2->1`), `build(4, 3) = {nullptr}` $\rightarrow$ 2 trees rooted at `3`.
- Total = `2 + 1 + 2 = 5` BSTs.

**Final Output:** All 5 structurally unique BSTs.

### 4. Why This Works

Returning `{nullptr}` on `lo > hi` eliminates special-case branches for leaf nodes (`lo == hi`), while `memo[lo][hi]` shares immutable child subtree pointers in $O(1)$ per lookup.

### 5. Important Edge Cases & Follow-Ups

- **`n == 1`:** `build(1, 1)` returns a single-element vector `{new TreeNode(1)}`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \cdot C_n)$ | Generates $C_n = \frac{1}{n+1}\binom{2n}{n}$ trees, each of size $n$ ($C_8 = 1430$). |
| **Space** | $O(n \cdot C_n)$ | Memoizes all sub-interval tree lists (`memo[lo][hi]`) and output roots. |

> **Interview Pattern:** Memoized Interval Divide-and-Conquer Construction (`build(lo, hi)` returning `{nullptr}` on `lo > hi`).
