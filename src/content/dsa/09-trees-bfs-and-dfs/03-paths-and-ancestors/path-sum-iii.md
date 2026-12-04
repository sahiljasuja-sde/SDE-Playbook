---
title: Path Sum III
order: 19
subsection: Paths and Ancestors
difficulty: Medium
leetcode: https://leetcode.com/problems/path-sum-iii/
tags: [dsa, cpp, trees, dfs, prefix-sum, hash-map]
---

# LeetCode 437 — Path Sum III

**LeetCode:** [Path Sum III](https://leetcode.com/problems/path-sum-iii/)

## Problem

Given the `root` of a binary tree and an integer `targetSum`, return the number of paths where the sum of the values along the path equals `targetSum`. The path **does not need to start or end at the root or a leaf**, but it must go **downwards** (traveling only from parent nodes to child nodes).

**Example:**
```text
Input:  root = [10, 5, -3, 3, 2, null, 11, 3, -2, null, 1], targetSum = 8
Output: 3
Explanation: Paths {5, 3}, {5, 2, 1}, and {-3, 11} each sum to 8.
```

---

## Optimal Approach: Root-to-Node Prefix Sum HashMap with Backtracking

### 1. Core Intuition

Every downward path from ancestor `u` to node `v` is simply a contiguous subarray along the root-to-`v` path!
1. Maintain a `unordered_map<long long, int> prefixCount` storing how many ancestor prefixes along the **current active root-to-node path** have each cumulative sum (seeded with `prefixCount[0] = 1` for paths starting at `root`).
2. At `node`, update `currSum += node->val`. Any ancestor prefix with sum `currSum - targetSum` yields a valid downward path ending at `node`—add `prefixCount[currSum - targetSum]` to `paths`.
3. Increment `++prefixCount[currSum]`, recurse into `left` and `right`, and **decrement `--prefixCount[currSum]`** on exit so sibling subtrees cannot pair with non-ancestor prefixes!

### 2. Optimal C++ Solution

```cpp
#include <unordered_map>
using namespace std;

class Solution {
    int dfs(TreeNode* node, long long currSum, int targetSum,
            unordered_map<long long, int>& prefixCount) {
        if (!node) return 0;

        currSum += node->val;
        int count = 0;
        auto it = prefixCount.find(currSum - targetSum);
        if (it != prefixCount.end()) {
            count += it->second;
        }

        ++prefixCount[currSum];
        count += dfs(node->left, currSum, targetSum, prefixCount);
        count += dfs(node->right, currSum, targetSum, prefixCount);
        --prefixCount[currSum];  // Backtrack: remove current prefix before leaving subtree

        return count;
    }

public:
    int pathSum(TreeNode* root, int targetSum) {
        unordered_map<long long, int> prefixCount;
        prefixCount[0] = 1;
        return dfs(root, 0LL, targetSum, prefixCount);
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [10, 5, -3, 3, 2, null, 11, 3, -2, null, 1]`, `targetSum = 8`

- `10`: `currSum = 10`, look up `2` (0), `prefix[10] = 1`.
- `5`: `currSum = 15`, look up `7` (0), `prefix[15] = 1`.
- `3` (child of 5): `currSum = 18`, look up `18 - 8 = 10` (`prefix[10] == 1` $\rightarrow$ `+1` for `{5, 3}`).
- `2` (child of 5) $\rightarrow$ `1`: `currSum = 18`, look up `10` (`prefix[10] == 1` $\rightarrow$ `+1` for `{5, 2, 1}`).
- Backtrack to `10`, go right to `-3` (`currSum = 7`) $\rightarrow$ `11` (`currSum = 18`, look up `10` $\rightarrow$ `+1` for `{-3, 11}`).

**Final Output:** `3`

### 4. Why This Works

Generalizes "Subarray Sum Equals K" (LC 560) from a 1D array to every root-to-leaf branch simultaneously in $O(n)$ time instead of $O(n^2)$ nested DFS starts.

### 5. Important Edge Cases

- **`targetSum == 0`:** Querying `prefixCount[currSum - targetSum]` **before** `++prefixCount[currSum]` ensures an empty zero-length path at `node` itself is not counted.
- **Large node values (`10^9`):** Using `long long currSum` prevents signed 32-bit overflow across deep trees.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ average | Each node performs $O(1)$ hash map lookup, increment, and decrement. |
| **Space** | $O(H)$ | `prefixCount` holds at most $H + 1$ active ancestor sums along the current recursion stack. |

> **Interview Pattern:** Tree Prefix-Sum HashMap (`prefix[currSum - target]` + `--prefix[currSum]` on exit). Always backtrack `prefixCount` when leaving a subtree so unrelated branches never cross-contaminate.
