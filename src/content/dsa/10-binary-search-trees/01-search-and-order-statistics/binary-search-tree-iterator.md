---
title: Binary Search Tree Iterator
order: 39
subsection: Search and Order Statistics
difficulty: Medium
leetcode: https://leetcode.com/problems/binary-search-tree-iterator/
tags: [dsa, cpp, trees, bst, stack, design]
---

# LeetCode 173 — Binary Search Tree Iterator

**LeetCode:** [Binary Search Tree Iterator](https://leetcode.com/problems/binary-search-tree-iterator/)

## Problem

Implement the `BSTIterator` class representing an in-order iterator over a Binary Search Tree:
- `BSTIterator(TreeNode* root)`: Initializes the iterator positioned before the smallest element.
- `int next()`: Moves the pointer to the right and returns the next smallest number.
- `bool hasNext()`: Returns `true` if there is a next number in the traversal, otherwise `false`.

Both `next()` and `hasNext()` must run in **average $O(1)$ time** and use **$O(H)$ memory**.

**Example:**
```text
Input:  BSTIterator([7, 3, 15, null, null, 9, 20]), next(), next(), hasNext(), next(), hasNext(), next(), hasNext(), next(), hasNext()
Output: 3, 7, true, 9, true, 15, true, 20, false
```

---

## Optimal Approach: Controlled Iterative Inorder Left-Spine Stack

### 1. Core Intuition

Break iterative inorder traversal into pause-and-resume steps using `stack<TreeNode*> st`:
- **Helper `pushLeftSpine(TreeNode* node)`:** While `node != nullptr`, push `node` onto `st` and advance `node = node->left`.
- **Constructor:** Call `pushLeftSpine(root)` so `st.top()` is the smallest element in the BST.
- **`hasNext()`:** Return `!st.empty()` in $O(1)$.
- **`next()`:** Pop `curr = st.top()`, call `pushLeftSpine(curr->right)` to stage the next inorder elements, and return `curr->val`.

### 2. Optimal C++ Solution

```cpp
#include <stack>
using namespace std;

class BSTIterator {
    stack<TreeNode*> st;

    void pushLeftSpine(TreeNode* node) {
        while (node) {
            st.push(node);
            node = node->left;
        }
    }

public:
    BSTIterator(TreeNode* root) {
        pushLeftSpine(root);
    }

    int next() {
        TreeNode* curr = st.top();
        st.pop();
        if (curr->right) {
            pushLeftSpine(curr->right);
        }
        return curr->val;
    }

    bool hasNext() const {
        return !st.empty();
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [7, 3, 15, null, null, 9, 20]`

- **Init:** `pushLeftSpine(7)` $\rightarrow$ `st = [7, 3]`.
- `next()`: pop `3` (no right child), returns `3`; `st = [7]`.
- `next()`: pop `7`, `pushLeftSpine(15)` pushes `15`, `9` $\rightarrow$ `st = [15, 9]`, returns `7`.
- `next()`: pop `9`, returns `9`; `st = [15]`.
- `next()`: pop `15`, `pushLeftSpine(20)` pushes `20` $\rightarrow$ `st = [20]`, returns `15`.
- `next()`: pop `20`, returns `20`; `st = []`, `hasNext()` $\rightarrow$ `false`.

### 4. Why This Works

Across $n$ calls to `next()`, every node in the tree is pushed onto `st` **once** and popped **once** ($2n$ total stack operations), giving **amortized $O(1)$ time per `next()`** while holding at most $H$ nodes at any instant.

### 5. Important Edge Cases

- **Right-skewed tree:** `st` holds at most `1` node at any time (`push` then `pop` on each `next()`).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | Amortized $O(1)$ per `next()`, $O(1)$ `hasNext()` | $2n$ total stack operations across $n$ calls to `next()`. |
| **Space** | $O(H)$ | Stack depth bounded by tree height $H$. |

> **Interview Pattern:** Lazy Left-Spine Coroutine Stack (`pushLeftSpine(curr->right)` on pop). Powers two-sum BST iterators (LC 653) and BST merging in $O(H)$ space.
