---
title: Linked List in Binary Tree
order: 63
subsection: Paths and Ancestors
difficulty: Medium
leetcode: https://leetcode.com/problems/linked-list-in-binary-tree/
tags: [dsa, cpp, trees, linked-list, dfs, recursion]
---

# LeetCode 1367 — Linked List in Binary Tree

**LeetCode:** [Linked List in Binary Tree](https://leetcode.com/problems/linked-list-in-binary-tree/)

## Problem

Given a binary tree `root` and a linked list with `head` as the first node, return `true` if **all the elements in the linked list** starting from `head` correspond to some **downward path** connected in the binary tree, otherwise `false`.

**Example:**
```text
Input:  head = [4, 2, 8], root = [1, 4, 4, null, 2, 2, null, 1, null, 6, 8]
Output: true
Explanation: Downward path 4 -> 2 -> 8 inside the right subtree of root matches head.
```

---

## Optimal Approach: Dual-Function DFS (Tree Anchor Search + Contiguous Path Matcher)

### 1. Core Intuition

Separate the two responsibilities cleanly into two recursive helpers (mirroring `Subtree of Another Tree` LC 572):
1. **`matchFrom(ListNode* listNode, TreeNode* treeNode)`:** Checks whether the remaining linked list `listNode` matches a **contiguous downward path anchored at `treeNode`**:
   - If `!listNode`, every list node matched $\rightarrow$ return `true`.
   - If `!treeNode || listNode->val != treeNode->val`, mismatch $\rightarrow$ return `false`.
   - Return `matchFrom(listNode->next, treeNode->left) || matchFrom(listNode->next, treeNode->right)`.
2. **`isSubPath(ListNode* head, TreeNode* root)`:** Tries every tree node as a starting anchor:
   - Return `matchFrom(head, root) || isSubPath(head, root->left) || isSubPath(head, root->right)`.

### 2. Optimal C++ Solution

```cpp
class Solution {
    bool matchFrom(ListNode* listNode, TreeNode* treeNode) {
        if (!listNode) return true;
        if (!treeNode || listNode->val != treeNode->val) return false;

        return matchFrom(listNode->next, treeNode->left) ||
               matchFrom(listNode->next, treeNode->right);
    }

public:
    bool isSubPath(ListNode* head, TreeNode* root) {
        if (!head) return true;
        if (!root) return false;

        return matchFrom(head, root) ||
               isSubPath(head, root->left) ||
               isSubPath(head, root->right);
    }
};
```

### 3. Detailed Dry Run

**Input:** `head = [4, 2, 8]`, `root = [1, 4, 4, null, 2, 2, null, 1, null, 6, 8]`

- `isSubPath(4, root=1)`: `matchFrom(4, 1)` fails (`4 != 1`).
- Left child `4`: `matchFrom(4, 4)` $\rightarrow$ `matchFrom(2, 2)` $\rightarrow$ `matchFrom(8, 1)` fails.
- Right child `4`: `matchFrom(4, 4)` $\rightarrow$ `matchFrom(2, 2)` $\rightarrow$ `matchFrom(8, 8)` $\rightarrow$ `matchFrom(nullptr, ...)` returns `true`!

**Final Output:** `true`

### 4. Why This Works

Keeping `matchFrom` separate from `isSubPath` avoids resetting `listNode` back to `head` mid-path, which would erroneously allow non-contiguous skips inside the tree.

### 5. Important Edge Cases

- **Partial match followed by a full match deeper down (`head = [1, 2]`, `root = [1, 1, null, 2]`):** `matchFrom(head, root)` fails on `1 -> 1`, while `isSubPath(head, root->left)` succeeds starting from the second `1`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(N \cdot \min(L, H))$ | Up to $N$ starting tree nodes, each exploring at most depth $\min(L, H)$ ($O(N + L)$ possible with KMP automaton over the linked list). |
| **Space** | $O(H)$ | Recursion stack depth bounded by tree height $H$. |

> **Interview Pattern:** Two-Tier Pattern Matching (`isSubPath` iterates anchors; `matchFrom` enforces contiguous child transitions). Never reset `head` inside the contiguous matcher.
