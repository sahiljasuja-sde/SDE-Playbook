---
title: Merge Two Sorted Lists – LeetCode 21 (Easy)
order: 2
subsection: DSA
---

# Merge Two Sorted Lists – LeetCode 21 (Easy)

* **LeetCode Link:** [LeetCode 21 – Merge Two Sorted Lists](https://leetcode.com/problems/merge-two-sorted-lists/)
* **Section & Pattern:** Section A – Linked List | Pattern A3 – Sentinel (Dummy) Node
* **Difficulty:** Easy
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Microsoft, Google, Meta, Apple, Bloomberg, Adobe, Goldman Sachs

---

## 1. Problem Statement
You are given the heads of two sorted linked lists `list1` and `list2`.

**Merge the two lists into one sorted list**. The list should be made by **splicing together the nodes** of the first two lists (reusing existing nodes rather than allocating new ones).

Return the `head` of the merged linked list.

### Examples
* **Example 1:** `list1 = [1, 2, 4], list2 = [1, 3, 4]` $\rightarrow$ Output: `[1, 1, 2, 3, 4, 4]`
* **Example 2:** `list1 = [], list2 = []` $\rightarrow$ Output: `[]`
* **Example 3:** `list1 = [], list2 = [0]` $\rightarrow$ Output: `[0]`

---

## 2. Key Intuition

Attach a stack-allocated sentinel `dummy` node and a `tail = &dummy` pointer so we never need special code to initialize the output `head`:
1. While both `list1 != nullptr` and `list2 != nullptr`, pick whichever front node has the smaller value (`list1->val <= list2->val`), link `tail->next` to that node, advance that list pointer, and advance `tail = tail->next`.
2. When one list runs out (`list1 == nullptr` or `list2 == nullptr`), the remaining non-null list is **already sorted**, so attach it in $O(1)$ time via `tail->next = (list1 != nullptr) ? list1 : list2;`.
3. Return `dummy.next`.

---

## 3. Detailed Step-by-Step Walkthrough

Consider `list1 = 1 -> 2 -> 4` and `list2 = 1 -> 3 -> 4`:
1. Start: `dummy -> nullptr`, `tail = &dummy`.
2. `list1->val (1) <= list2->val (1)`: attach `list1`'s `1`, `list1` becomes `2`, `tail` becomes `1`.
3. `list1->val (2) > list2->val (1)`: attach `list2`'s `1`, `list2` becomes `3`, `tail` becomes `1`.
4. `list1->val (2) <= list2->val (3)`: attach `list1`'s `2`, `list1` becomes `4`, `tail` becomes `2`.
5. `list1->val (4) > list2->val (3)`: attach `list2`'s `3`, `list2` becomes `4`, `tail` becomes `3`.
6. `list1->val (4) <= list2->val (4)`: attach `list1`'s `4`, `list1` becomes `nullptr`, `tail` becomes `4`.
7. Loop exits (`list1 == nullptr`). Attach remainder `list2` (`4 -> nullptr`): `tail->next = list2`.
8. Return `dummy.next` (`1 -> 1 -> 2 -> 3 -> 4 -> 4`).

---

## 4. C++ Solution (Iterative, $O(1)$ Auxiliary Space)

```cpp
class Solution {
public:
    ListNode* mergeTwoLists(ListNode* list1, ListNode* list2) {
        ListNode dummy(0);
        ListNode* tail = &dummy;

        while (list1 != nullptr && list2 != nullptr) {
            if (list1->val <= list2->val) {
                tail->next = list1;
                list1 = list1->next;
            } else {
                tail->next = list2;
                list2 = list2->next;
            }
            tail = tail->next;
        }

        // Attach whichever list still has remaining sorted nodes
        tail->next = (list1 != nullptr) ? list1 : list2;

        return dummy.next;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N + M)$ where $N$ and $M$ are the lengths of list1 and list2.

**Space Complexity:** $O(1)$ auxiliary space — splices existing nodes in-place without allocating new nodes.

## 6. Common Mistakes to Avoid

- **Forgetting tail = tail->next; after attaching a node:** Overwrites the same link repeatedly and leaves tail stuck on dummy
- **Not attaching the leftover list after the while loop:** Drops the remaining sorted suffix of whichever list had more elements.

## 7. Interview Follow-Ups & Q&A

**Q:** How does this generalize to merging K sorted linked lists?

**A:** LeetCode 23 (Merge k Sorted Lists) uses a min-heap of size $K$ holding the current head of each non-empty list, repeatedly popping the smallest node and pushing its next in $O(N \log K)$ time

---
