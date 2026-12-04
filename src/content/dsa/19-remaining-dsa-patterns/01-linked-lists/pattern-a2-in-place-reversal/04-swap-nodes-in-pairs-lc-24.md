---
title: Swap Nodes in Pairs – LeetCode 24 (Medium)
order: 5
subsection: DSA
---

# Swap Nodes in Pairs – LeetCode 24 (Medium)

* **LeetCode Link:** [LeetCode 24 – Swap Nodes in Pairs](https://leetcode.com/problems/swap-nodes-in-pairs/)
* **Section & Pattern:** Section A – Linked List | Pattern A2 – In-Place Reversal (`k = 2`)
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Microsoft, Google, Meta, Apple, Bloomberg, Uber

---

## 1. Problem Statement
Given a linked list, **swap every two adjacent nodes** and return its head. You must solve the problem **without modifying the values in the list's nodes** (i.e., only nodes themselves may be changed).

### Examples
* **Example 1:** `head = [1, 2, 3, 4]` $\rightarrow$ Output: `[2, 1, 4, 3]`
* **Example 2:** `head = []` $\rightarrow$ Output: `[]`
* **Example 3:** `head = [1]` $\rightarrow$ Output: `[1]`

---

## 2. Key Intuition

Swapping adjacent pairs is **reversing groups of size `k = 2`**. Using a `dummy` node before `head`:
* At each step, let `prev = &dummy` (initially).
* While `prev->next != nullptr && prev->next->next != nullptr`:
  * Let `first = prev->next` and `second = first->next`.
  * Relink:
    * `prev->next = second;`
    * `first->next = second->next;`
    * `second->next = first;`
  * Advance `prev = first;` to prepare for the next pair.

---

## 3. Detailed Step-by-Step Walkthrough

Consider `1 -> 2 -> 3 -> 4`:
* Init: `prev = dummy` (`dummy -> 1 -> 2 -> 3 -> 4`).
* **Pair 1:** `first = 1`, `second = 2`.
  * `dummy->next = 2`
  * `1->next = 3`
  * `2->next = 1`
  * List becomes `2 -> 1 -> 3 -> 4`; advance `prev = 1`.
* **Pair 2:** `first = 3`, `second = 4`.
  * `1->next = 4`
  * `3->next = nullptr`
  * `4->next = 3`
  * List becomes `2 -> 1 -> 4 -> 3`; advance `prev = 3`.
* `prev->next` is `nullptr` $\rightarrow$ loop ends, return `dummy.next` (`2 -> 1 -> 4 -> 3`).

---

## 4. C++ Solution ($O(1)$ Space)

```cpp
class Solution {
public:
    ListNode* swapPairs(ListNode* head) {
        if (head == nullptr || head->next == nullptr) {
            return head;
        }

        ListNode dummy(0);
        dummy.next = head;
        ListNode* prev = &dummy;

        while (prev->next != nullptr && prev->next->next != nullptr) {
            ListNode* first = prev->next;
            ListNode* second = first->next;

            // Perform swap of `first` and `second`
            prev->next = second;
            first->next = second->next;
            second->next = first;

            // Move `prev` to the end of the swapped pair (`first`)
            prev = first;
        }

        return dummy.next;
    }
};

```

### Line-by-Line Explanation

while (prev->next != nullptr && prev->next->next != nullptr): Guarantees there are at least two nodes ahead (first and second) to swap; if only one node remains at the end of an odd-length list, it stays in place.prev = first;: After swapping [first, second] into [second, first], first sits immediately before the next pair.

## 5. Complexity Analysis

**Time Complexity:** $O(N)$ — visits each node once.

**Space Complexity:** $O(1)$ — constant pointer storage.

## 6. Common Mistakes to Avoid

Updating second->next = first before first->next = second->next: If second->next is overwritten first, you lose the pointer to the rest of the list after second.

## 7. Interview Follow-Ups & Q&A

**Q:** How is this related to LeetCode 25?

**A:** LeetCode 24 is literally reverseKGroup(head, 2)—swapping pairs is the special case of $k$-group reversal with group size $2$.
---

Reply **`next`** for **Batch 4** (completing **Pattern A2** with **#5 Rotate List (LC 61)**, **#6 Maximum Twin Sum of a Linked List (LC 2130)**, and **#7 Reverse Nodes in Even Groups (LC 2074)**, plus starting **Pattern A3: Sentinel (Dummy) Node & Manipulation**)!
