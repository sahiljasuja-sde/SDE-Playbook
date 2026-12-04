---
title: Convert Sorted Array to Binary Search Tree
order: 38
subsection: Construction and Serialization
difficulty: Easy
leetcode: https://leetcode.com/problems/convert-sorted-array-to-binary-search-tree/
tags: [dsa, cpp, trees, bst, divide-and-conquer, recursion]
---

# LeetCode 108 — Convert Sorted Array to Binary Search Tree

**LeetCode:** [Convert Sorted Array to Binary Search Tree](https://leetcode.com/problems/convert-sorted-array-to-binary-search-tree/)

## Problem

Given an integer array `nums` sorted in **strictly ascending order**, convert it to a **height-balanced** Binary Search Tree.

**Example:**
```text
Input:  nums = {-10, -3, 0, 5, 9}
Output: [0, -3, 9, -10, null, 5]
Explanation: Picking middle element 0 as root splits {-10, -3} and {5, 9} into equal-sized subtrees.
```

---

## Optimal Approach: Midpoint Divide-and-Conquer Recursion

### 1. Core Intuition

Because `nums` is already sorted in ascending order, it represents the **inorder traversal** of the desired BST:
1. For subarray `[left, right]`, if `left > right`, return `nullptr`.
2. Choose `int mid = left + (right - left) / 2` as `root = new TreeNode(nums[mid])`.
3. Recursively build `root->left = build(nums, left, mid - 1)` and `root->right = build(nums, mid + 1, right)`.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
    TreeNode* build(const vector<int>& nums, int left, int right) {
        if (left > right) return nullptr;

        int mid = left + (right - left) / 2;
        TreeNode* root = new TreeNode(nums[mid]);
        root->left = build(nums, left, mid - 1);
        root->right = build(nums, mid + 1, right);
        return root;
    }

public:
    TreeNode* sortedArrayToBST(vector<int>& nums) {
        return build(nums, 0, static_cast<int>(nums.size()) - 1);
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {-10, -3, 0, 5, 9}` (`left = 0, right = 4`)

- `mid = 2` (`nums[2] = 0`) $\rightarrow$ `root = 0`.
  - Left `[0, 1]`: `mid = 0` (`-10`) $\rightarrow$ right `[1, 1]` builds `-3`.
  - Right `[3, 4]`: `mid = 3` (`5`) $\rightarrow$ right `[4, 4]` builds `9`.

**Final Output:** `[0, -10, 5, null, -3, null, 9]` (height-balanced BST of height 3)

### 4. Why This Works

Splitting at `mid` ensures left and right subtrees differ in node count by at most `1` at every recursive level, guaranteeing $O(\log n)$ height balance.

### 5. Important Edge Cases

- **Single element (`{1}`):** `mid = 0` creates a single leaf node `[1]`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Constructs each of the $n$ tree nodes in $O(1)$ time. |
| **Space** | $O(\log n)$ | Balanced recursion call stack of depth $\lceil \log_2(n + 1) \rceil$ (excluding output tree). |

> **Interview Pattern:** Sorted-Range Midpoint Partition (`mid = left + (right - left) / 2`). Converts any sorted random-access array into a minimum-height BST.
