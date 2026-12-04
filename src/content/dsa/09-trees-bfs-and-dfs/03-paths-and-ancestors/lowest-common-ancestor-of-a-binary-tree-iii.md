---
title: Lowest Common Ancestor of a Binary Tree III
order: 28
subsection: Paths and Ancestors
difficulty: Medium
leetcode: https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-tree-iii/
tags: [dsa, cpp, trees, two-pointers, linked-list]
---

# LeetCode 1650 — Lowest Common Ancestor of a Binary Tree III

**LeetCode:** [Lowest Common Ancestor of a Binary Tree III](https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-tree-iii/)

## Problem

Given two nodes of a binary tree `p` and `q`, return their **lowest common ancestor (LCA)**. Each node contains a reference to its parent (`Node* parent`), and the `root` of the tree is **not** given.

**Example:**
```text
Input:  p = 5 (depth 1), q = 4 (depth 3, child of 2 -> child of 5)
Output: 5
Explanation: Walking upward via parent pointers reduces directly to finding the intersection of two singly linked lists.
```

---

## Optimal Approach: $O(1)$-Space Two-Pointer Path-Length Equalization

### 1. Core Intuition

Following `node = node->parent` turns the ancestor paths `p -> root` and `q -> root` into **two singly linked lists intersecting at their LCA** (identical to LC 160 — Intersection of Two Linked Lists)!

Initialize `Node* a = p` and `Node* b = q`:
- Advance `a = (a != nullptr) ? a->parent : q`
- Advance `b = (b != nullptr) ? b->parent : p`

If `p` is at depth $d_p$ and `q` is at depth $d_q$, after switching heads at `root->parent` (`nullptr`), both pointers travel the exact same total distance $d_p + d_q - d_{\text{LCA}}$ and collide at the **LCA node**!

### 2. Optimal C++ Solution

```cpp
class Solution {
public:
    Node* lowestCommonAncestor(Node* p, Node* q) {
        Node* a = p;
        Node* b = q;

        while (a != b) {
            a = a ? a->parent : q;
            b = b ? b->parent : p;
        }

        return a;
    }
};
```

### 3. Detailed Dry Run

**Input:** `p = 5` (`5 -> 3 -> null`), `q = 4` (`4 -> 2 -> 5 -> 3 -> null`)

- Step 1: `a = 3`, `b = 2`
- Step 2: `a = nullptr`, `b = 5`
- Step 3: `a = 4` (switched to `q`), `b = 3`
- Step 4: `a = 2`, `b = nullptr`
- Step 5: `a = 5`, `b = 5` (switched to `p`) $\rightarrow$ `a == b` (`5`)!

**Final Output:** Node `5`

### 4. Why This Works

Switching pointers across `p` and `q` automatically cancels out the depth difference $|d_p - d_q|$ without needing an `unordered_set` or computing depths first.

### 5. Important Edge Cases

- **`p` and `q` at identical depth:** Both pointers meet at the LCA on the very first upward pass before ever hitting `nullptr`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(H)$ | At most $2H$ parent steps where $H$ is tree height. |
| **Space** | $O(1)$ | Uses only two pointers (`a` and `b`). |

> **Interview Pattern:** Linked-List Intersection Two-Pointer Switch (`a = a ? a->parent : q`). Whenever tree nodes expose `parent` pointers, avoid `unordered_set` and align depths in $O(1)$ space.
