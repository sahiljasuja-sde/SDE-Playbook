---
title: Maximum Binary Tree
order: 47
subsection: Construction, Serialization, and Encodings
difficulty: Medium
leetcode: https://leetcode.com/problems/maximum-binary-tree/
tags: [dsa, cpp, trees, monotonic-stack, stack]
---

# LeetCode 654 — Maximum Binary Tree

**LeetCode:** [Maximum Binary Tree](https://leetcode.com/problems/maximum-binary-tree/)

## Problem

You are given an integer array `nums` with no duplicates. A **maximum binary tree** is built recursively:
1. Create a root node whose value is the maximum value in `nums`.
2. Recursively build the left subtree on the subarray prefix to the left of the maximum value.
3. Recursively build the right subtree on the subarray suffix to the right of the maximum value.

Return the maximum binary tree built from `nums`.

**Example:**
```text
Input:  nums = {3, 2, 1, 6, 0, 5}
Output: [6, 3, 5, null, 2, 0, null, null, 1]
Explanation: 6 is root; max of {3, 2, 1} is 3 (left child); max of {0, 5} is 5 (right child).
```

---

## Optimal Approach: $O(n)$ Monotonic Decreasing Stack (Cartesian Tree Construction)

### 1. Core Intuition

While naive divide-and-conquer takes $O(n^2)$ on sorted inputs, a Maximum Binary Tree is a **Cartesian Tree** and can be built in **strictly $O(n)$ time** using a **monotonic decreasing stack** `vector<TreeNode*> stk` representing the right spine of the tree built so far:
1. Allocate `TreeNode* curr = new TreeNode(num)`.
2. While `!stk.empty() && stk.back()->val < num`:
   - Pop smaller nodes; the **last popped node** is the maximum element to `curr`'s left that is smaller than `num`, so attach `curr->left = stk.back()` and `stk.pop_back()`.
3. After the loop, if `!stk.empty()`, `stk.back()` is the **nearest greater element to `curr`'s left**, so attach `stk.back()->right = curr`.
4. Push `curr` onto `stk`.
5. At the end, the bottom of the stack `stk.front()` holds the global maximum (the root).

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    TreeNode* constructMaximumBinaryTree(vector<int>& nums) {
        vector<TreeNode*> stk;
        stk.reserve(nums.size());

        for (int num : nums) {
            TreeNode* curr = new TreeNode(num);

            while (!stk.empty() && stk.back()->val < num) {
                curr->left = stk.back();
                stk.pop_back();
            }

            if (!stk.empty()) {
                stk.back()->right = curr;
            }

            stk.push_back(curr);
        }

        return stk.front();
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {3, 2, 1, 6, 0, 5}`

- `3`: `stk = [3]`.
- `2`: `3->right = 2`, `stk = [3, 2]`.
- `1`: `2->right = 1`, `stk = [3, 2, 1]`.
- `6`: pops `1`, pops `2`, pops `3` (`6->left = 3`), `stk = [6]`.
- `0`: `6->right = 0`, `stk = [6, 0]`.
- `5`: pops `0` (`5->left = 0`), `6->right = 5`, `stk = [6, 5]`.
- `stk.front()` is node `6`.

**Final Output:** `[6, 3, 5, null, 2, 0, null, null, 1]`

### 4. Why This Works

Maintaining the right spine in strictly decreasing order ensures every element is pushed onto and popped from `stk` at most once, collapsing worst-case $O(n^2)$ range-max scans into $O(n)$.

### 5. Important Edge Cases

- **Strictly ascending array (`{1, 2, 3, 4}`):** Each element pops the previous root as its `left` child in $O(n)$ total steps.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Amortized $O(1)$ per element (each node is pushed once and popped at most once). |
| **Space** | $O(n)$ | Monotonic stack holds at most $n$ nodes. |

> **Interview Pattern:** Monotonic Stack Cartesian Tree (`curr->left = lastPopped`, `stk.back()->right = curr`). Turns $O(n^2)$ range-maximum tree construction into a single linear pass.
