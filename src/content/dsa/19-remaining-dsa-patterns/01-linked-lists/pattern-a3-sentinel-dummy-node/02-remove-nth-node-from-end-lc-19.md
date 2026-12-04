---
title: Remove Nth Node From End of List – LeetCode 19 (Medium)
order: 3
subsection: DSA
---

# Remove Nth Node From End of List – LeetCode 19 (Medium)

* **LeetCode Link:** [LeetCode 19 – Remove Nth Node From End of List](https://leetcode.com/problems/remove-nth-node-from-end-of-list/)
* **Section & Pattern:** Section A – Linked List | Pattern A3 – Sentinel (Dummy) Node + Two-Pointer Gap
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Meta, Microsoft, Google, Apple, Bloomberg, Uber

---

## 1. Problem Statement
Given the `head` of a linked list, **remove the `n`-th node from the end of the list** (1-indexed from the tail) and return its `head`.

**Follow-up:** Can you do this in **one pass**?

### Examples
* **Example 1:** `head = [1, 2, 3, 4, 5], n = 2` $\rightarrow$ 2nd node from end is `4` $\rightarrow$ Output: `[1, 2, 3, 5]`
* **Example 2:** `head = [1], n = 1` $\rightarrow$ Output: `[]`
* **Example 3:** `head = [1, 2], n = 1` $\rightarrow$ Output: `[1]`

---

## 2. Key Intuition: Fixed `n`-Step Lead + Dummy Predecessor

To delete a node in a singly linked list, we need a pointer to the node **immediately before** the target node (`prev->next = target->next`):
1. Create `dummy` pointing to `head`, and set both `fast = &dummy` and `slow = &dummy`.
2. Advance `fast` forward **`n + 1` steps** (or `n` steps, then advance both until `fast->next == nullptr`—advancing `fast` `n` steps from `&dummy` and then moving both until `fast->next == nullptr` leaves `slow` **one node before** the target!).
   * Let's verify on `[1, 2, 3, 4, 5]`, `n = 2`:
     * `fast` starts at `dummy` (`0`), moves `2` steps $\rightarrow$ `fast` is at node `2`.
     * Now move `slow` and `fast` together while `fast->next != nullptr`:
       * `fast` moves `2 -> 3 -> 4 -> 5` (`3` steps); `slow` moves `dummy -> 1 -> 2 -> 3` (`3` steps).
       * Now `fast->next == nullptr` (`fast` is at `5`, the tail), and **`slow` is at node `3`**—right before the 2nd node from the end (`4`)!
3. Delete target cleanly: `slow->next = slow->next->next;`, then return `dummy.next`.

---

## 3. Detailed Step-by-Step Walkthrough

Consider `head = [1, 2], n = 2` (removing the **head** node `1`):
1. `dummy -> 1 -> 2 -> nullptr`. Both `slow` and `fast` start at `dummy`.
2. Advance `fast` `n = 2` steps: `dummy -> 1 -> 2` (`fast` is at `2`).
3. `fast->next` is already `nullptr`, so the second loop runs `0` times. `slow` is still at `dummy`.
4. `slow->next = slow->next->next` sets `dummy->next = 2` (bypassing `1`).
5. Return `dummy.next` (`2 -> nullptr`).

---

## 4. C++ Solution (Single-Pass, $O(1)$ Space)

```cpp
class Solution {
public:
    ListNode* removeNthFromEnd(ListNode* head, int n) {
        ListNode dummy(0);
        dummy.next = head;

        ListNode* slow = &dummy;
        ListNode* fast = &dummy;

        // Advance `fast` by `n` steps
        for (int i = 0; i < n; ++i) {
            fast = fast->next;
        }

        // Move both until `fast` reaches the last node (`fast->next == nullptr`)
        while (fast->next != nullptr) {
            slow = slow->next;
            fast = fast->next;
        }

        // `slow->next` is the n-th node from the end
        ListNode* toDelete = slow->next;
        slow->next = toDelete->next;
        // Note: `delete toDelete;` only if caller does not manage node lifetimes externally

        return dummy.next;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(L)$ where $L$ is the length of the list — visits each node at most once in a single pass.

**Space Complexity:** $O(1)$ — constant pointer variables.

## 6. Common Mistakes to Avoid

- **Omitting dummy when n == L (removing head):** Without a dummy predecessor, removing head requires a separate branch
- **Moving fast n + 1 steps instead of n steps (or vice versa):** Always trace n = 1 (removing tail) and n = L (removing head) on a 2-node list to verify off-by-one alignment.

## 7. Interview Follow-Ups & Q&A

**Q:** In C++ production code, should you delete toDelete?

**A:** If your function owns heap allocation (new ListNode), yes—delete toDelete prevents memory leaks; on LeetCode, delete is generally safe or optional depending on whether the test harness frees nodes itself, so be clear with the interviewer about ownership semantics

---
