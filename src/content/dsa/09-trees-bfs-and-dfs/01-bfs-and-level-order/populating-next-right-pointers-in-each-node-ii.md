---
title: Populating Next Right Pointers in Each Node II
order: 67
subsection: BFS and Level Order
difficulty: Medium
leetcode: https://leetcode.com/problems/populating-next-right-pointers-in-each-node-ii/
tags: [dsa, cpp, trees, bfs, pointers, linked-list]
---

# LeetCode 117 — Populating Next Right Pointers in Each Node II

**LeetCode:** [Populating Next Right Pointers in Each Node II](https://leetcode.com/problems/populating-next-right-pointers-in-each-node-ii/)

## Problem Overview

Populate every `next` pointer to point to its immediate right neighbor on the same level for **any arbitrary binary tree** (not necessarily complete or perfect) using **$O(1)$ auxiliary space**.

**Example:**
```text
Input:  root = [1, 2, 3, 4, 5, null, 7]
Output: [1, #, 2, 3, #, 4, 5, 7, #]
Explanation: Node 5's next pointer bridges across missing left child of 3 directly to 7.
```

---

## Optimal Approach: $O(1)$-Space Stack-Allocated Dummy-Head Level Builder

### 1. Core Intuition

Unlike a perfect tree, an arbitrary binary tree may have missing children and gaps between cousins. Solve this cleanly by building the **next level as a linked list anchored at a stack-allocated sentinel `Node dummy(0)`**:
1. Set `Node* curr = root` (head of the current level).
2. While `curr != nullptr`:
   - Initialize `Node dummy(0)` and `Node* tail = &dummy`.
   - Walk across the current level (`while (curr)`):
     - If `curr->left`: append `tail->next = curr->left; tail = tail->next;`.
     - If `curr->right`: append `tail->next = curr->right; tail = tail->next;`.
     - Advance `curr = curr->next`.
   - Move `curr = dummy.next` (the first existing node on the newly stitched child level, or `nullptr` if none exist).

### 2. Optimal C++ Solution

```cpp
class Solution {
public:
    Node* connect(Node* root) {
        Node* curr = root;

        while (curr) {
            Node dummy(0);
            Node* tail = &dummy;

            while (curr) {
                if (curr->left) {
                    tail->next = curr->left;
                    tail = tail->next;
                }
                if (curr->right) {
                    tail->next = curr->right;
                    tail = tail->next;
                }
                curr = curr->next;
            }

            curr = dummy.next;
        }

        return root;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [1, 2, 3, 4, 5, null, 7]`

- **Level 0 (`curr = 1`):** `dummy -> 2 -> 3`, `curr` becomes `dummy.next = 2`.
- **Level 1 (`curr = 2`):**
  - `curr = 2`: `dummy -> 4 -> 5`.
  - `curr = 3`: `3->left` is null; `3->right` appends `7` $\rightarrow$ `dummy -> 4 -> 5 -> 7`.
  - `curr` becomes `dummy.next = 4`.
- **Level 2 (`curr = 4`):** `4, 5, 7` have no children $\rightarrow$ `dummy.next == nullptr` $\rightarrow$ exits.

**Final Output:** `[1, #, 2, 3, #, 4, 5, 7, #]`

### 4. Why This Works

Using a fresh stack-allocated `Node dummy(0)` per level eliminates both heap allocation and special-case tracking for the first child of the next level.

### 5. Important Edge Cases

- **Right-leaning sparse trees (`[1, null, 2, null, 3]`):** `dummy.next` cleanly locates `2` and then `3` even when every left child is missing.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Every node is visited once when building its children's list and once when scanning its own level. |
| **Space** | $O(1)$ | Only stack variables `dummy`, `tail`, and `curr` are used. |

> **Interview Pattern:** Dummy-Sentinel Level Stitching (`Node dummy(0); Node* tail = &dummy;`). Generalizes LC 116 to arbitrary sparse binary trees in $O(1)$ space.
