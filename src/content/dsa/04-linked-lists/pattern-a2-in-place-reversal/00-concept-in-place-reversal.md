---
title: Pattern A2: In-Place Reversal of Linked List — Concept Guide
order: 1
subsection: DSA
---

# Pattern A2: In-Place Reversal of Linked List — Concept Guide

* **Section:** Section A – Linked List
* **Pattern:** Pattern A2 – In-Place Reversal of Linked List
* **Priority:** **P1 – Must Do** (7 High-Yield Questions)
* **Target Companies:** Amazon, Microsoft, Google, Meta, NVIDIA, Apple, Bloomberg, ByteDance
* **Key Data Structure:** Singly Linked List (`ListNode*`)

---

## 1. Core Concept & Intuition

Reversing a singly linked list in-place means flipping the direction of every `next` pointer so `curr->next` points backward to `prev` instead of forward to `nextTemp`, using **$O(1)$ extra memory** and **$O(N)$ time**.

### Three-Pointer Invariant
At every step of the iterative reversal loop:
* `prev` points to the **already-reversed prefix head** (initially `nullptr`).
* `curr` points to the **current node** whose outgoing `next` pointer is about to be flipped.
* `nextTemp` saves `curr->next` **before** overwriting `curr->next = prev` so we do not lose access to the rest of the list.

When `curr` becomes `nullptr`, `prev` points to the **new head** of the reversed segment.

---

## 2. Standard C++ Templates

### Template 1: Full List Reversal
```cpp
ListNode* reverseList(ListNode* head) {
    ListNode* prev = nullptr;
    ListNode* curr = head;

    while (curr != nullptr) {
        ListNode* nextTemp = curr->next; // 1. Save next node
        curr->next = prev;              // 2. Flip pointer backward
        prev = curr;                    // 3. Advance prev
        curr = nextTemp;                // 4. Advance curr
    }

    return prev; // New head
}
// Template 2: Reversing k Nodes & Returning Next Segment Start
// Reverses at most `k` nodes starting at `head`, returning {newHead, nextGroupStart}
pair<ListNode*, ListNode*> reverseKNodes(ListNode* head, int k) {
    ListNode* prev = nullptr;
    ListNode* curr = head;
    int count = 0;

    while (curr != nullptr && count < k) {
        ListNode* nextTemp = curr->next;
        curr->next = prev;
        prev = curr;
        curr = nextTemp;
        ++count;
    }

    return {prev, curr}; // prev = new head of reversed block, curr = first node after block
}

```

## 3. Master Problem Checklist (Pattern A2)

| # | Problem | LeetCode | Difficulty | Core variation |
| ---: | --- | ---: | --- | --- |
| 1 | Reverse Linked List | LC 206 | Easy | Standard 3-pointer (prev, curr, nextTemp) reversal |
| 2 | Reverse Linked List II | LC 92 | Medium | Dummy head + locate left - 1 + reverse right - left + 1 nodes + stitch |
| 3 | Reverse Nodes in k-Group | LC 25 | Hard | Check k nodes exist; reverse block of k and stitch boundary pointers |
| 4 | Swap Nodes in Pairs | LC 24 | Medium | Special case of k = 2 reversal with dummy predecessor |
| 5 | Rotate List | LC 61 | Medium | Find length N, form ring (tail->next = head), cut at N - (k % N) |
| 6 | Maximum Twin Sum of a Linked List | LC 2130 | Medium | Fast/slow middle + reverse second half + twin sum max |
| 7 | Reverse Nodes in Even Groups | LC 2074 | Medium | Group sizes 1, 2, 3, ...; reverse only groups with even actual length |

## 4. Common Pitfalls & Interview Tips

- **Always save nextTemp = curr->next before curr->next = prev:** Overwriting curr->next immediately severs the remaining chain
- **Use a dummy node when head itself might change:** Reversing from index 1 (left == 1) or swapping the first pair changes the head node; a dummy node pointing to head eliminates special cases

---
