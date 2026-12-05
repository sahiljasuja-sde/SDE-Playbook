---
title: Pattern A3: Sentinel (Dummy) Node & Manipulation — Concept Guide
order: 1
subsection: DSA
---

# Pattern A3: Sentinel (Dummy) Node & Manipulation — Concept Guide

* **Section:** Section A – Linked List
* **Pattern:** Pattern A3 – Sentinel (Dummy) Node & Manipulation
* **Priority:** **P1 – Must Do** (6 High-Yield Questions)
* **Target Companies:** Amazon, Microsoft, Google, Meta, Apple, Bloomberg, Uber
* **Key Data Structure:** Singly Linked List (`ListNode*`)

---

## 1. Core Concept & Intuition

Many linked-list operations fail or become cluttered with `if (head == nullptr)` and `if (removing head)` branches because `head` has **no predecessor pointer**.

By creating a stack-allocated **sentinel / dummy node** (`ListNode dummy(0); dummy.next = head;`):
1. **Uniform Head Handling:** `head` is now just `dummy.next`, so deleting, inserting before, or reordering the first node uses the **exact same pointer logic** as any interior node.
2. **Safe Return Value:** Even if the original `head` is removed or replaced, `dummy.next` always points to the valid start of the resulting list (or `nullptr` if all nodes were removed).

---

## 2. Standard C++ Dummy Node Pattern
```cpp
ListNode dummy(0);
dummy.next = head;
ListNode* prev = &dummy;
ListNode* curr = head;

while (curr != nullptr) {
    if (shouldRemove(curr)) {
        prev->next = curr->next;
        // Optionally delete curr if owning memory; in LeetCode test harnesses, nodes are managed externally
        curr = prev->next;
    } else {
        prev = curr;
        curr = curr->next;
    }
}

return dummy.next;

```

## 3. Master Problem Checklist (Pattern A3)

| # | Problem | LeetCode | Difficulty | Core variation |
| ---: | --- | ---: | --- | --- |
| 1 | Merge Two Sorted Lists | LC 21 | Easy | Dummy tail pointer + two-pointer sorted merge |
| 2 | Remove Nth Node From End of List | LC 19 | Medium | Dummy + fast lead by n steps so slow stops right before target |
| 3 | Partition List | LC 86 | Medium | Two dummy heads (before < x and after >= x) spliced together |
| 4 | Remove Duplicates from Sorted List II | LC 82 | Medium | Dummy + skip all nodes sharing a duplicate value |
| 5 | Add Two Numbers | LC 2 | Medium | Dummy head + reverse-digit addition with carry |
| 6 | Copy List with Random Pointer | LC 138 | Medium | Node cloning + random pointer mapping (HashMap or interleaved nodes) |

## 4. Common Pitfalls & Interview Tips

Stack allocation (ListNode dummy(0);) vs. heap new ListNode(0): Using a local ListNode dummy(0); avoids leaking heap memory on every call while letting you pass &dummy as a ListNode*.
---

Reply **`next`** for **Batch 5**: **Section 

**A:** Linked List — Pattern A3: Sentinel (Dummy) Node & Manipulation** (**#1 Merge Two Sorted Lists (LC 21)**, **#2 Remove Nth Node From End (LC 19)**, **#3 Partition List (LC 86)**, and **#4 Remove Duplicates from Sorted List II (LC 82)**)!
