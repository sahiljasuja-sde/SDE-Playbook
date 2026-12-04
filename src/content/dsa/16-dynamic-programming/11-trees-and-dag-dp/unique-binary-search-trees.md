---
title: Unique Binary Search Trees
order: 1094
difficulty: Medium
leetcode: https://leetcode.com/problems/unique-binary-search-trees/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, tree-dp, catalan, math]
subsection: "Dynamic Programming - Trees and DAG DP"
---

# LeetCode 96 — Unique Binary Search Trees

**LeetCode:** [Unique Binary Search Trees](https://leetcode.com/problems/unique-binary-search-trees/)

## Problem

Given an integer `n`, return *the number of structurally unique **BST'**s (binary search trees) which has exactly `n` nodes of unique values from `1` to `n`*.

**Example:**
```text
Input:  n = 3
Output: 5
Explanation: Five structurally distinct BSTs can be built from {1, 2, 3}.
```

---

## Optimal Approach: Root-Partition Catalan Tree DP ($O(n^2)$ Time, $O(n)$ Space)

### 1. Core Intuition

Any contiguous sorted set of `nodes` distinct keys has the **exact same number** of structurally unique BSTs `dp[nodes]` regardless of its starting offset (`dp[0] = 1` for the empty tree, `dp[1] = 1` for a single node):
- Choosing the $r$-th smallest element (`1 <= r <= nodes`) as the **root** leaves `r - 1` smaller elements for the left subtree (`dp[r - 1]` shapes) and `nodes - r` larger elements for the right subtree (`dp[nodes - r]` shapes).
- Because left and right subtree shapes combine independently, sum the Cartesian product across all root choices:
  $$\text{dp}[\text{nodes}] = \sum_{r = 1}^{\text{nodes}} \text{dp}[r - 1] \cdot \text{dp}[\text{nodes} - r]$$

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int numTrees(int n) {
        vector<int> dp(n + 1, 0);
        dp[0] = 1; // Empty BST
        dp[1] = 1; // Single-node BST

        for (int nodes = 2; nodes <= n; ++nodes) {
            for (int root = 1; root <= nodes; ++root) {
                dp[nodes] += dp[root - 1] * dp[nodes - root];
            }
        }

        return dp[n];
    }
};
```

### 3. Detailed Dry Run

**Input:** `n = 3`

- Init: `dp = {1, 1, 0, 0}`.
- `nodes = 2`:
  - `root = 1`: `dp[0] * dp[1] = 1 * 1 = 1`.
  - `root = 2`: `dp[1] * dp[0] = 1 * 1 = 1`.
  - `dp[2] = 2`.
- `nodes = 3`:
  - `root = 1`: `dp[0] * dp[2] = 1 * 2 = 2`.
  - `root = 2`: `dp[1] * dp[1] = 1 * 1 = 1`.
  - `root = 3`: `dp[2] * dp[0] = 2 * 1 = 2`.
  - `dp[3] = 2 + 1 + 2 = 5`.

**Final Output:** `5`

### 4. Why This Works

Inorder traversal of a BST is strictly sorted, so picking root rank `r` uniquely partitions the sorted keys into prefix `1 .. r - 1` and suffix `r + 1 .. nodes`, matching the Catalan recurrence $C_n = \sum_{r=1}^n C_{r-1} C_{n-r}$.

### 5. Important Edge Cases & Follow-Ups

- **`n == 1`:** Outer loop `nodes = 2 <= 1` skips and returns `dp[1] = 1`.
- **Follow-up — $O(n)$ Closed-Form Catalan Formula:** $C_n = \frac{1}{n + 1}\binom{2n}{n}$, computable iteratively via `c = c * 2 * (2 * i + 1) / (i + 2)` in `int64_t`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n^2)$ | Evaluates `nodes` root splits for each size `nodes = 2 .. n` ($n \le 19$). |
| **Space** | $O(n)$ | Single 1D integer table of size `n + 1`. |

> **Interview Pattern:** Catalan Root-Decomposition DP (`dp[n] = sum_{r=1..n} dp[r - 1] * dp[n - r]`). Also solves valid parentheses count and full binary tree enumeration.
