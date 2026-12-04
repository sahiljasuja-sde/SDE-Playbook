---
title: Kth Smallest Element in a BST
order: 64
subsection: "Trees & Tries"
difficulty: Medium
leetcode: https://leetcode.com/problems/kth-smallest-element-in-a-bst/
tags: [dsa, cpp, faang-160, trees, bst, stack, dfs]
---

# LeetCode 230 — Kth Smallest Element in a BST

**LeetCode:** [Kth Smallest Element in a BST](https://leetcode.com/problems/kth-smallest-element-in-a-bst/)

## Problem

Given the `root` of a binary search tree and an integer `k` (1-indexed), return the **$k$-th smallest value** of all the values of the nodes in the tree.

**Example:**
```text
Input:  root = [5, 3, 6, 2, 4, null, null, 1], k = 3
Output: 3
Explanation: In-order traversal yields {1, 2, 3, 4, 5, 6}; the 3rd visited element is 3.
```

---

## Optimal Approach: Iterative Controlled In-Order Traversal with Early Exit

### 1. Core Intuition

An in-order traversal (`Left -> Node -> Right`) visits BST nodes in **strictly ascending sorted order**. Using an iterative explicit stack lets us **halt immediately** as soon as the $k$-th node is popped without traversing the rest of the tree:
1. Initialize `stack<TreeNode*> st` and `TreeNode* curr = root`.
2. While `curr != nullptr || !st.empty()`:
   - Push all left descendants: `while (curr != nullptr) { st.push(curr); curr = curr->left; }`.
   - Pop `curr = st.top(); st.pop();`.
   - Decrement `--k`; if `k == 0`, return `curr->val` immediately!
   - Step into the right subtree: `curr = curr->right`.

### 2. Optimal C++ Solution

```cpp
#include <stack>
using namespace std;

struct TreeNode {
    int val;
    TreeNode* left;
    TreeNode* right;
    TreeNode() : val(0), left(nullptr), right(nullptr) {}
    TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
    TreeNode(int x, TreeNode* left, TreeNode* right) : val(x), left(left), right(right) {}
};

class Solution {
public:
    int kthSmallest(TreeNode* root, int k) {
        stack<TreeNode*> st;
        TreeNode* curr = root;

        while (curr != nullptr || !st.empty()) {
            while (curr != nullptr) {
                st.push(curr);
                curr = curr->left;
            }

            curr = st.top();
            st.pop();

            if (--k == 0) {
                return curr->val;
            }

            curr = curr->right;
        }

        return -1;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [5, 3, 6, 2, 4, null, null, 1]`, `k = 3`

- Push left spine: `st = [5, 3, 2, 1]`.
- Pop `1` (`k` becomes `2`), `curr = nullptr`.
- Pop `2` (`k` becomes `1`), `curr = nullptr`.
- Pop `3` (`k` becomes `0`) $\rightarrow$ returns `3` immediately without ever visiting `4`, `5`, or `6`!

**Final Output:** `3`

### 4. Why This Works

Iterative stack-based in-order traversal gives generator-like control over recursion, stopping after visiting $O(h + k)$ nodes instead of scanning all $n$ nodes.

### 5. Important Edge Cases & Follow-Ups

- **Follow-up — Frequent insertions/deletions + `kthSmallest` queries:** Augment every `TreeNode` with a `leftSubtreeSize` (or total `subtreeSize`) field; at each node, compare `k` against `leftSize + 1` to route left or right in **$O(h)$ time** per query!

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(h + k)$ | Descends $h$ levels to the minimum node, then pops $k$ elements before halting. |
| **Space** | $O(h)$ | Explicit stack holds at most $h$ ancestor nodes along the active path. |

> **Interview Pattern:** Iterative Generator In-Order Stack. Always mention augmenting each node with `subtreeSize` ($O(h)$ per query) when asked the dynamic insert/delete follow-up.
