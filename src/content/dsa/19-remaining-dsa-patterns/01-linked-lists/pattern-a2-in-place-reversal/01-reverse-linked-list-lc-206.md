---
title: Reverse Linked List – LeetCode 206 (Easy)
order: 2
subsection: DSA
---

# Reverse Linked List – LeetCode 206 (Easy)

* **LeetCode Link:** [LeetCode 206 – Reverse Linked List](https://leetcode.com/problems/reverse-linked-list/)
* **Section & Pattern:** Section A – Linked List | Pattern A2 – In-Place Reversal
* **Difficulty:** Easy
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Microsoft, Google, Meta, Apple, Bloomberg, Adobe, Goldman Sachs

---

## 1. Problem Statement
Given the `head` of a singly linked list, **reverse the list**, and return the **reversed list's head**.

### Examples
* **Example 1:** `1 -> 2 -> 3 -> 4 -> 5 -> nullptr` $\rightarrow$ Output: `5 -> 4 -> 3 -> 2 -> 1 -> nullptr`
* **Example 2:** `1 -> 2 -> nullptr` $\rightarrow$ Output: `2 -> 1 -> nullptr`
* **Example 3:** `nullptr` $\rightarrow$ Output: `nullptr`

---

## 2. Key Intuition

In a singly linked list, each node only knows its forward neighbor (`curr->next`). To reverse all links in-place:
1. Keep `prev = nullptr` (the node that `curr` should point **back** to).
2. Before setting `curr->next = prev`, save `nextTemp = curr->next` so we don't lose the rest of the forward list.
3. Shift `prev = curr` and `curr = nextTemp`, repeating until `curr == nullptr`.
4. Return `prev`, which now points to the old tail (the new head).

---

## 3. Detailed Step-by-Step Walkthrough

Consider `1 -> 2 -> 3 -> nullptr`:

| Iteration | `prev` | `curr` | `nextTemp` (before flip) | Pointer Change | Reversed Prefix |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Initial | `nullptr` | `1` | — | — | `nullptr` |
| 1 | `1` | `2` | `2` | `1->next = nullptr` | `1 -> nullptr` |
| 2 | `2` | `3` | `3` | `2->next = 1` | `2 -> 1 -> nullptr` |
| 3 | `3` | `nullptr` | `nullptr` | `3->next = 2` | `3 -> 2 -> 1 -> nullptr` |

Loop ends (`curr == nullptr`) $\rightarrow$ return `prev` (node `3`).

---

## 4. C++ Solutions

### Approach 1: Iterative Three-Pointer (Optimal Space)
```cpp
class Solution {
public:
    ListNode* reverseList(ListNode* head) {
        ListNode* prev = nullptr;
        ListNode* curr = head;

        while (curr != nullptr) {
            ListNode* nextTemp = curr->next;
            curr->next = prev;
            prev = curr;
            curr = nextTemp;
        }

        return prev;
    }
};
// Approach 2: Recursive Reversal
class SolutionRecursive {
public:
    ListNode* reverseList(ListNode* head) {
        if (head == nullptr || head->next == nullptr) {
            return head;
        }

        ListNode* newHead = reverseList(head->next);
        head->next->next = head; // Make next node point back to head
        head->next = nullptr;    // Prevent cycle at old head

        return newHead;
    }
};

```

### Line-by-Line Explanation (Iterative)ListNode* nextTemp = curr->next;: Preserves the unvisited remainder of the list before curr->next is overwritten.curr->next = prev;: Reverses the current link.prev = curr; curr = nextTemp;: Advances both pointers one node forward along the original direction.return prev;: When curr hits nullptr, prev is the last valid node visited—the new head.

## 5. Complexity Analysis

Iterative: Time $O(N)$, Space $O(1)$.

Recursive: Time $O(N)$, Space $O(N)$ due to the recursion call stack.

## 6. Interview Follow-Ups & Q&A

**Q:** Why prefer the iterative version in production systems code?

**A:** It avoids $O(N)$ call-stack growth and potential stack overflow on very long linked lists while keeping stack frame overhead constant.

**Q:** In the recursive solution, why is head->next = nullptr; critical?

**A:** Without setting head->next = nullptr, the original first node still points to the original second node (which now points back to head), creating a 2-node cycle at the end of the reversed list.
---
