---
title: Reverse Linked List
order: 45
subsection: "Linked Lists"
difficulty: Easy
leetcode: https://leetcode.com/problems/reverse-linked-list/
tags: [dsa, cpp, faang-160, linked-list]
---

# LeetCode 206 — Reverse Linked List

**LeetCode:** [Reverse Linked List](https://leetcode.com/problems/reverse-linked-list/)

## Problem

Given the `head` of a singly linked list, reverse the list in-place and return the reversed list's new head.

**Example:**
```text
Input:  head = 1 -> 2 -> 3 -> 4 -> 5
Output: 5 -> 4 -> 3 -> 2 -> 1
Explanation: Every node's next pointer is reversed to point to its predecessor in a single O(n) pass.
```

---

## Optimal Approach: Iterative Three-Pointer In-Place Flip

### 1. Core Intuition

Reversing a singly linked list requires flipping `curr->next = prev` at each node without losing access to the remainder of the unvisited list:
1. Initialize `ListNode* prev = nullptr` and `ListNode* curr = head`.
2. While `curr != nullptr`:
   - Save the forward link: `ListNode* nxt = curr->next`.
   - Reverse the current link: `curr->next = prev`.
   - Advance both pointers: `prev = curr; curr = nxt;`.
3. When `curr` reaches `nullptr`, `prev` points to the original tail (now the new head).

### 2. Optimal C++ Solution

```cpp
struct ListNode {
    int val;
    ListNode* next;
    ListNode() : val(0), next(nullptr) {}
    ListNode(int x) : val(x), next(nullptr) {}
    ListNode(int x, ListNode* next) : val(x), next(next) {}
};

class Solution {
public:
    ListNode* reverseList(ListNode* head) {
        ListNode* prev = nullptr;
        ListNode* curr = head;

        while (curr != nullptr) {
            ListNode* nxt = curr->next;
            curr->next = prev;
            prev = curr;
            curr = nxt;
        }

        return prev;
    }
};
```

### 3. Detailed Dry Run

**Input:** `1 -> 2 -> 3 -> nullptr`

- Init: `prev = nullptr`, `curr = 1`.
- Step 1: `nxt = 2`, `1->next = nullptr`, `prev = 1`, `curr = 2` (`1 -> nullptr`).
- Step 2: `nxt = 3`, `2->next = 1`, `prev = 2`, `curr = 3` (`2 -> 1 -> nullptr`).
- Step 3: `nxt = nullptr`, `3->next = 2`, `prev = 3`, `curr = nullptr` (`3 -> 2 -> 1 -> nullptr`).
- Loop ends $\rightarrow$ returns `prev` (`3`).

**Final Output:** `3 -> 2 -> 1`

### 4. Why This Works

Capturing `nxt = curr->next` **before** mutating `curr->next = prev` preserves the forward chain while rewiring every node in-place without allocating new nodes.

### 5. Important Edge Cases & Follow-Ups

- **Empty list (`head == nullptr`) or single node (`1 -> nullptr`):** Loop executes 0 or 1 times and returns `nullptr` or `1` cleanly.
- **Follow-up — Recursive approach:** `ListNode* newHead = reverseList(head->next); head->next->next = head; head->next = nullptr;` runs in $O(n)$ time and $O(n)$ recursion stack space.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Visits each of the $n$ nodes once. |
| **Space** | $O(1)$ | Rewires pointers in-place using only three pointer variables. |

> **Interview Pattern:** Three-Pointer In-Place Reversal (`nxt = curr->next; curr->next = prev; prev = curr; curr = nxt;`). Fundamental primitive inside LC 143 (Reorder List), LC 234 (Palindrome Linked List), and LC 25 (Reverse Nodes in k-Group).
