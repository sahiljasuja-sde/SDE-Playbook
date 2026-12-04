---
title: Most Frequent Subtree Sum
order: 54
subsection: DFS Traversals and Properties
difficulty: Medium
leetcode: https://leetcode.com/problems/most-frequent-subtree-sum/
tags: [dsa, cpp, trees, dfs, hash-map]
---

# LeetCode 508 — Most Frequent Subtree Sum

**LeetCode:** [Most Frequent Subtree Sum](https://leetcode.com/problems/most-frequent-subtree-sum/)

## Problem

Given the `root` of a binary tree, return the **most frequent subtree sum** (the sum of all node values formed by the subtree rooted at that node, including the node itself). If there is a tie, return **all** values with the highest frequency in any order.

**Example:**
```text
Input:  root = [5, 2, -3]
Output: {2, -3, 4}
Explanation: Subtree sums are 2, -3, and 5 + 2 - 3 = 4; all occur once.
```

---

## Optimal Approach: Post-Order Subtree Sum Aggregation + Frequency HashMap

### 1. Core Intuition

1. Run post-order DFS returning `sum = node->val + dfs(node->left) + dfs(node->right)`.
2. Increment `int count = ++freq[sum]` and track `maxFreq = max(maxFreq, count)`.
3. Iterate over `freq` and collect every `sum` whose frequency equals `maxFreq`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

class Solution {
    unordered_map<int, int> freq;
    int maxFreq = 0;

    int computeSum(TreeNode* node) {
        if (!node) return 0;

        int total = node->val + computeSum(node->left) + computeSum(node->right);
        maxFreq = max(maxFreq, ++freq[total]);
        return total;
    }

public:
    vector<int> findFrequentTreeSum(TreeNode* root) {
        freq.clear();
        maxFreq = 0;
        computeSum(root);

        vector<int> res;
        for (const auto& [sum, count] : freq) {
            if (count == maxFreq) {
                res.push_back(sum);
            }
        }
        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [5, 2, -5]`

- Leaf `2`: `sum = 2`, `freq[2] = 1`, `maxFreq = 1`.
- Leaf `-5`: `sum = -5`, `freq[-5] = 1`, `maxFreq = 1`.
- Root `5`: `sum = 5 + 2 + (-5) = 2`, `freq[2] = 2`, `maxFreq = 2`.
- Collect sums with `count == 2` $\rightarrow$ `{2}`.

**Final Output:** `{2}`

### 4. Why This Works

Post-order evaluation computes each subtree's sum in $O(1)$ from its children's returned sums, avoiding redundant subtree scans.

### 5. Important Edge Cases

- **All distinct subtree sums:** `maxFreq` is `1`, returning all $n$ subtree sums.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ average | Single post-order traversal plus linear scan over at most $n$ unique sums. |
| **Space** | $O(n)$ | `freq` hash map stores up to $n$ subtree sums plus $O(H)$ call stack. |

> **Interview Pattern:** Post-Order Subtree Reduction + Frequency Map (`maxFreq = max(maxFreq, ++freq[subVal])`).
