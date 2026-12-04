---
title: Populating Next Right Pointers in Each Node
order: 66
subsection: BFS and Level Order
difficulty: Medium
leetcode: https://leetcode.com/problems/populating-next-right-pointers-in-each-node/
tags: [dsa, cpp, trees, bfs, pointers]
---

# LeetCode 116 — Populating Next Right Pointers in Each Node

**LeetCode:** [Populating Next Right Pointers in Each Node](https://leetcode.com/problems/populating-next-right-pointers-in-each-node/)

## Problem Overview

Given a **perfect binary tree** where every node has an extra `next` pointer initialized to `nullptr`, connect each `next` pointer to its immediate right neighbor on the same depth level (or leave it `nullptr` at the right edge).

**Example:**
```text
Input:  root = [1, 2, 3, 4, 5, 6, 7]
Output: [1, #, 2, 3, #, 4, 5, 6, 7, #]
Explanation: Level 1 links 2 -> 3 -> null; Level 2 links 4 -> 5 -> 6 -> 7 -> null.
```

---

## Optimal Approach: $O(1)$-Space Level-by-Level `next` Pointer Stitching

### 1. Core Intuition

Instead of allocating an $O(n)$ BFS queue, use the **`next` pointers already wired on level `d`** as a linked list to stitch level `d + 1`:
1. Track `Node* leftmost = root` (the first node of the current level).
2. While `leftmost->left != nullptr` (because the tree is perfect, having a left child guarantees all children on level `d + 1` exist):
   - Walk `curr = leftmost` across level `d` via `curr = curr->next`:
     - **Same-parent stitch:** `curr->left->next = curr->right`.
     - **Cross-parent bridge:** If `curr->next != nullptr`, connect `curr->right->next = curr->next->left`.
   - Descend to the next level: `leftmost = leftmost->left`.

### 2. Optimal C++ Solution

```cpp
class Solution {
public:
    Node* connect(Node* root) {
        if (!root) return nullptr;

        Node* leftmost = root;
        while (leftmost->left) {
            Node* curr = leftmost;
            while (curr) {
                curr->left->next = curr->right;
                if (curr->next) {
                    curr->right->next = curr->next->left;
                }
                curr = curr->next;
            }
            leftmost = leftmost->left;
        }

        return root;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [1, 2, 3, 4, 5, 6, 7]`

- `leftmost = 1`:
  - `curr = 1`: sets `2->next = 3`; `1->next` is `nullptr`.
  - Descend `leftmost = 2`.
- `leftmost = 2`:
  - `curr = 2`: sets `4->next = 5`; since `2->next == 3`, sets `5->next = 3->left = 6`.
  - `curr = 3`: sets `6->next = 7`; `3->next` is `nullptr`.
  - Descend `leftmost = 4`.
- `4->left == nullptr` $\rightarrow$ loop terminates.

**Final Output:** All horizontal `next` links populated.

### 4. Why This Works

Every level's completed `next` chain acts as an implicit FIFO queue, removing the $O(n)$ queue memory overhead of standard BFS.

### 5. Important Edge Cases

- **Empty tree (`nullptr`) or single root (`[1]`):** Handled cleanly without dereferencing null pointers.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Visits each node once across all levels. |
| **Space** | $O(1)$ | Uses only two cursor pointers (`leftmost` and `curr`). |

> **Interview Pattern:** Established-Level-as-Queue (`curr->right->next = curr->next->left`). Whenever a tree structure exposes horizontal `next` links, traverse level `d` as a linked list to wire level `d + 1` in $O(1)$ space.
