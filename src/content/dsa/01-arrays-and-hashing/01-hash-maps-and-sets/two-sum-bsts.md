---
title: Two Sum BSTs
order: 6
subsection: Hash Maps and Sets
difficulty: Medium
leetcode: https://leetcode.com/problems/two-sum-bsts/
tags: [dsa, cpp, hashing, hash-set, binary-search-tree, dfs]
---

# LeetCode 1214 — Two Sum BSTs

**LeetCode:** [Two Sum BSTs](https://leetcode.com/problems/two-sum-bsts/)

## Problem

Given the roots of two Binary Search Trees `root1` and `root2`, return `true` if and only if there is a node in the first tree and a node in the second tree whose values sum up to a given integer `target`.

**Example:**
```text
Input:  root1 = [2, 1, 4], root2 = [1, 0, 3], target = 5
Output: true
Explanation: Node 2 from root1 and node 3 from root2 sum to 2 + 3 = 5.
```

---

## Optimal Approach: Tree 1 Hash Set + Tree 2 Complement Traversal

### 1. Core Intuition

Flatten the values of `root1` into an `unordered_set<int> values1` in a single traversal, then traverse `root2` and check in $O(1)$ average time whether `target - node->val` exists in `values1`.

*(Alternative $O(H_1 + H_2)$ space approach: run two simultaneous iterative BST iterators—one ascending in-order on `root1` and one descending reverse-in-order on `root2`—mimicking sorted Two Pointers.)*

### 2. Optimal C++ Solution

```cpp
#include <unordered_set>
using namespace std;

struct TreeNode {
    int val;
    TreeNode* left;
    TreeNode* right;
    TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
};

class Solution {
    void collectValues(TreeNode* node, unordered_set<int>& values) {
        if (!node) return;
        values.insert(node->val);
        collectValues(node->left, values);
        collectValues(node->right, values);
    }

    bool findComplement(TreeNode* node, const unordered_set<int>& values, int target) {
        if (!node) return false;
        if (values.count(target - node->val)) return true;
        return findComplement(node->left, values, target) ||
               findComplement(node->right, values, target);
    }

public:
    bool twoSumBSTs(TreeNode* root1, TreeNode* root2, int target) {
        unordered_set<int> values1;
        collectValues(root1, values1);
        return findComplement(root2, values1, target);
    }
};
```

### 3. Detailed Dry Run

**Input:** `root1 = [2, 1, 4]`, `root2 = [1, 0, 3]`, `target = 5`

1. **`collectValues(root1)`:** `values1 = {2, 1, 4}`.
2. **`findComplement(root2, target = 5)`:**
   - Visit `root2` (`1`): check `5 - 1 = 4` $\rightarrow$ found in `values1`!
   - Short-circuits and returns `true`.

### 4. Why This Works

Collecting all nodes of the first tree into an `unordered_set` converts cross-tree pair matching into an $O(1)$ lookup per node of the second tree.

### 5. Important Edge Cases

- **Negative node values & negative target:** `root1 = [-10, -20, 5], root2 = [3, 1, 8], target = -17` $\rightarrow$ `-20 + 3 = -17` matches cleanly.
- **Single-node trees:** `root1 = [0], root2 = [0], target = 0` $\rightarrow$ returns `true`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(N_1 + N_2)$ | Visits each node in both trees at most once with $O(1)$ set operations. |
| **Space** | $O(N_1 + H_2)$ | `values1` stores $N_1$ integers plus $O(H_2)$ recursion stack on `root2`. |

> **Interview Pattern:** Cross-Container Complement Set. When finding a cross-pair between two structures `A` and `B`, materialize `A` into an `unordered_set` and stream `B` against `target - b`.
