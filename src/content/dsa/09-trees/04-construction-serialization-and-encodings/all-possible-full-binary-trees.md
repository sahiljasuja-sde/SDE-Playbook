---
title: All Possible Full Binary Trees
order: 56
subsection: Construction, Serialization, and Encodings
difficulty: Medium
leetcode: https://leetcode.com/problems/all-possible-full-binary-trees/
tags: [dsa, cpp, trees, dynamic-programming, memoization, recursion]
---

# LeetCode 894 — All Possible Full Binary Trees

**LeetCode:** [All Possible Full Binary Trees](https://leetcode.com/problems/all-possible-full-binary-trees/)

## Problem

Given an integer `n`, return a list of all possible **full binary trees** with `n` nodes (a binary tree where every node has either `0` or `2` children). Each node of each tree in the answer must have `Node.val == 0`.

**Example:**
```text
Input:  n = 7
Output: 5 distinct full binary trees
Explanation: Partitioning 6 remaining nodes into (1, 5), (3, 3), and (5, 1) yields 2*1 + 1*1 + 1*2 = 5 trees.
```

---

## Optimal Approach: Top-Down Catalan Memoization over Odd Subtree Sizes

### 1. Core Intuition

Every full binary tree has `1` root plus an even number of children (`0` or `2` per internal node), so **`n` must be odd** (`n % 2 == 0` immediately returns `{}`):
1. **Base case (`n == 1`):** Return `{new TreeNode(0)}`.
2. **Recursive split:** Partition the remaining `n - 1` nodes into `leftCount` (`1, 3, 5, ..., n - 2`) and `rightCount = n - 1 - leftCount`.
3. For every `leftTree` in `solve(leftCount)` and every `rightTree` in `solve(rightCount)`, attach `new TreeNode(0, leftTree, rightTree)`.
4. Memoize `memo[n]` so smaller odd subtree lists are computed once.

### 2. Optimal C++ Solution

```cpp
#include <unordered_map>
#include <vector>
using namespace std;

class Solution {
    unordered_map<int, vector<TreeNode*>> memo;

public:
    vector<TreeNode*> allPossibleFBT(int n) {
        if (n % 2 == 0) return {};
        if (auto it = memo.find(n); it != memo.end()) {
            return it->second;
        }

        vector<TreeNode*> trees;
        if (n == 1) {
            trees.push_back(new TreeNode(0));
            return memo[1] = trees;
        }

        for (int leftNodes = 1; leftNodes < n; leftNodes += 2) {
            int rightNodes = n - 1 - leftNodes;
            const auto& leftTrees = allPossibleFBT(leftNodes);
            const auto& rightTrees = allPossibleFBT(rightNodes);

            for (TreeNode* leftSub : leftTrees) {
                for (TreeNode* rightSub : rightTrees) {
                    trees.push_back(new TreeNode(0, leftSub, rightSub));
                }
            }
        }

        return memo[n] = trees;
    }
};
```

### 3. Detailed Dry Run

**Input:** `n = 5`

- `solve(1)` $\rightarrow$ `[T1]` (1 tree).
- `solve(3)` $\rightarrow$ `left = 1, right = 1` $\rightarrow$ `[T3]` (1 tree).
- `solve(5)`:
  - `left = 1, right = 3` $\rightarrow$ `1 * 1 = 1` tree.
  - `left = 3, right = 1` $\rightarrow$ `1 * 1 = 1` tree.
- Returns `2` full binary trees.

### 4. Why This Works

The number of full binary trees on $2k + 1$ nodes equals the $k$-th Catalan number $C_k = \frac{1}{k+1}\binom{2k}{k}$; memoizing intermediate sizes avoids recomputing sub-forests across different `(leftNodes, rightNodes)` splits.

### 5. Important Edge Cases

- **Even `n` (`n = 2, 4, 6`):** Immediately pruned by `if (n % 2 == 0) return {};`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(2^{n/2})$ (Catalan $C_{(n-1)/2}$) | Proportional to the total number of generated output trees ($C_9 = 4862$ for $n \le 19$). |
| **Space** | $O(2^{n/2})$ | Stores all memoized subtrees across odd sizes up to $n$. |

> **Interview Pattern:** Catalan Subtree Partitioning (`left = 1, 3, ..., n - 2`). Parity pruning (`n % 2 == 0`) halves the DP state space immediately.
