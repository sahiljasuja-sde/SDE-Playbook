---
title: Convert Binary Search Tree to Sorted Doubly Linked List
order: 68
subsection: Augmented and Transformed BSTs
difficulty: Medium
leetcode: https://leetcode.com/problems/convert-binary-search-tree-to-sorted-doubly-linked-list/
tags: [dsa, cpp, trees, bst, linked-list, inorder]
---

# LeetCode 426 — Convert Binary Search Tree to Sorted Doubly Linked List

**LeetCode:** [Convert Binary Search Tree to Sorted Doubly Linked List](https://leetcode.com/problems/convert-binary-search-tree-to-sorted-doubly-linked-list/)

## Problem Overview

Convert a **Binary Search Tree** in-place into a **sorted circular doubly-linked list**, repurposing `left` as the predecessor pointer and `right` as the successor pointer, and return a pointer to the smallest node (`head`).

**Example:**
```text
Input:  root = [4, 2, 5, 1, 3]
Output: Circular list 1 <-> 2 <-> 3 <-> 4 <-> 5 <-> (back to 1), returning node 1.
```

---

## Optimal Approach: In-Place Inorder DFS with `head` & `prev` Pointers

### 1. Core Intuition

An inorder traversal of a BST visits nodes in **strictly sorted ascending order**:
1. Maintain two member pointers: `Node* head = nullptr` (the smallest element) and `Node* prev = nullptr` (the most recently visited node).
2. During `inorder(node)`:
   - Recurse `inorder(node->left)`.
   - If `!prev`, `node` is the minimum node $\rightarrow$ set `head = node`.
   - Else link bidirectionally: `prev->right = node` and `node->left = prev`.
   - Update `prev = node`.
   - Recurse `inorder(node->right)`.
3. After `inorder(root)` completes, close the circular loop: `head->left = prev` and `prev->right = head`.

### 2. Optimal C++ Solution

```cpp
class Solution {
    Node* head = nullptr;
    Node* prev = nullptr;

    void inorder(Node* node) {
        if (!node) return;

        inorder(node->left);

        if (!prev) {
            head = node;
        } else {
            prev->right = node;
            node->left = prev;
        }
        prev = node;

        inorder(node->right);
    }

public:
    Node* treeToDoublyList(Node* root) {
        if (!root) return nullptr;

        head = nullptr;
        prev = nullptr;
        inorder(root);

        head->left = prev;
        prev->right = head;
        return head;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [4, 2, 5, 1, 3]`

- Visit `1`: `prev == nullptr` $\rightarrow$ `head = 1`, `prev = 1`.
- Visit `2`: `1->right = 2`, `2->left = 1`, `prev = 2`.
- Visit `3`: `2->right = 3`, `3->left = 2`, `prev = 3`.
- Visit `4`: `3->right = 4`, `4->left = 3`, `prev = 4`.
- Visit `5`: `4->right = 5`, `5->left = 4`, `prev = 5`.
- Close circle: `1->left = 5`, `5->right = 1`.

**Final Output:** Node `1` (`1 <-> 2 <-> 3 <-> 4 <-> 5`)

### 4. Why This Works

Modifying `node->left` only after `inorder(node->left)` finishes ensures the left subtree is already visited before its pointer is overwritten.

### 5. Important Edge Cases

- **Empty tree (`root == nullptr`):** Guarded upfront to avoid dereferencing `head` or `prev`.
- **Single-node tree (`[1]`):** `head = prev = 1`, `1->left = 1` and `1->right = 1` (valid 1-node circular list).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Visits every node once in inorder traversal. |
| **Space** | $O(H)$ | Recursion stack depth bounded by tree height $H$ ($O(1)$ if Morris traversal is used). |

> **Interview Pattern:** Inorder `prev` Threading (`prev->right = curr; curr->left = prev;`). Standard template for flattening BSTs into sorted linked lists in-place.
