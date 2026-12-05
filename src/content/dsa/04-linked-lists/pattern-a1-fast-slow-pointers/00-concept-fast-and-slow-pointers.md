---
title: Pattern A1: Fast & Slow Pointers (Floyd's Tortoise & Hare) — Concept Guide
order: 1
subsection: DSA
---

# Pattern A1: Fast & Slow Pointers (Floyd's Tortoise & Hare) — Concept Guide

* **Section:** Section A – Linked List
* **Pattern:** Pattern A1 – Fast & Slow Pointers (Floyd's Tortoise & Hare)
* **Priority:** **P1 – Must Do** (8 High-Yield Questions)
* **Target Companies:** Google, Amazon, Microsoft, Meta, NVIDIA, Apple, Bloomberg, Uber
* **Key Data Structure:** Singly Linked List (`ListNode*`) / Implicit Functional Graph

---

## 1. Core Concept & Intuition

In a singly linked list, memory is **non-contiguous** and we lack random access (`arr[i]`). Two pointers moving at **different speeds**—typically `slow` moving **1 step** per iteration and `fast` moving **2 steps** per iteration—unlock $O(1)$ space solutions for problems that would otherwise require an $O(N)$ hash set or two full passes.

### Why Different Speeds Work
1. **Midpoint Discovery ($2\times$ Speed Ratio):** Because `fast` covers twice the distance of `slow` in every step, when `fast` reaches the end of the list (`nullptr` or the last node), `slow` has traveled half the total distance and sits directly at the **middle node** ($\lfloor N/2 \rfloor$).
2. **Cycle Detection (Relative Velocity):** Imagine two runners on a circular track—Runner A moves at $1\text{ m/s}$ and Runner B moves at $2\text{ m/s}$. Once both enter the cycle, the distance between `fast` and `slow` (measured forward from `fast` to `slow` along the cycle) **decreases by 1 node per step** ($2 - 1 = 1$). Because the gap shrinks by 1 each iteration without skipping over `slow`, `fast` is mathematically guaranteed to land on `slow` within at most $L$ steps (where $L$ is the cycle length).
3. **Cycle Entry Point ($F = b$ Distance Invariant):**
   * Let $F$ be the distance from `head` to the cycle entry node.
   * Let $a$ be the distance from the cycle entry node to the meeting point.
   * Let $b$ be the remaining distance from the meeting point back to the cycle entry node (so cycle length $C = a + b$).
   * When they meet:
     * Distance traveled by `slow`: $D_{\text{slow}} = F + a$
     * Distance traveled by `fast`: $D_{\text{fast}} = F + a + kC$ (for some integer $k \ge 1$)
     * Since $D_{\text{fast}} = 2 \cdot D_{\text{slow}}$:
       $$2(F + a) = F + a + kC \implies F + a = kC \implies F = kC - a = (k - 1)C + b$$
   * Starting one pointer at `head` (travels $F$ steps) and keeping the other at the meeting point (travels $(k-1)$ full loops plus $b$ steps) guarantees they collide **at the exact cycle entry node**!

---

## 2. Standard C++ Templates

### Template 1: Cycle Detection & Entry Point
```cpp
ListNode* detectCycle(ListNode* head) {
    ListNode *slow = head, *fast = head;
    while (fast != nullptr && fast->next != nullptr) {
        slow = slow->next;
        fast = fast->next->next;
        if (slow == fast) {
            ListNode* entry = head;
            while (entry != slow) {
                entry = entry->next;
                slow = slow->next;
            }
            return entry;
        }
    }
    return nullptr;
}
// Template 2: Finding the Middle Node
// For even length [1, 2, 3, 4], returns the SECOND middle node (3)
ListNode* middleNodeSecond(ListNode* head) {
    ListNode *slow = head, *fast = head;
    while (fast != nullptr && fast->next != nullptr) {
        slow = slow->next;
        fast = fast->next->next;
    }
    return slow;
}

// For even length [1, 2, 3, 4], returns the FIRST middle node (2) — ideal for splitting lists
ListNode* middleNodeFirst(ListNode* head) {
    ListNode *slow = head, *fast = head->next;
    while (fast != nullptr && fast->next != nullptr) {
        slow = slow->next;
        fast = fast->next->next;
    }
    return slow;
}

```

## 3. Master Problem Checklist (Pattern A1)

| # | Problem | LeetCode | Difficulty | Core variation |
| ---: | --- | ---: | --- | --- |
| 1 | Linked List Cycle | LC 141 | Easy | Basic slow == fast collision check |
| 2 | Linked List Cycle II | LC 142 | Medium | Reset entry = head after collision to find cycle start |
| 3 | Middle of the Linked List | LC 876 | Easy | Second middle node when fast reaches end |
| 4 | Palindrome Linked List | LC 234 | Easy | Midpoint + in-place reverse second half + compare |
| 5 | Reorder List | LC 143 | Medium | First middle split + reverse second half + interleave |
| 6 | Find the Duplicate Number | LC 287 | Medium | Array values as next pointers (nums[i]) + LC 142 |
| 7 | Intersection of Two Linked Lists | LC 160 | Easy | Two-pointer path equalization (A + B vs B + A) |
| 8 | Happy Number | LC 202 | Easy | Implicit sequence cycle detection via sum of squared digits |

## 4. Common Pitfalls & Interview Tips

- **Pointer Identity vs. Node Value:** Always compare slow == fast (memory addresses), never slow->val == fast->val
- **Null-Dereference Guard:** Always write while (fast != nullptr && fast->next != nullptr)—checking fast->next first crashes if fast == nullptr, and omitting fast->next crashes when fast->next->next is evaluated at the tail
- **Even-Length Middle Choice:** Know whether a downstream operation (like splitting a list for Merge Sort or Reorder List) needs the first middle (fast = head->next) or the second middle (fast = head)

---
