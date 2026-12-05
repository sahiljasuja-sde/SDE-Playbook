---
title: Partition List – LeetCode 86 (Medium)
order: 4
subsection: DSA
---

# Partition List – LeetCode 86 (Medium)

* **LeetCode Link:** [LeetCode 86 – Partition List](https://leetcode.com/problems/partition-list/)
* **Section & Pattern:** Section A – Linked List | Pattern A3 – Two Sentinel (Dummy) Lists
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Microsoft, Google, Meta, Bloomberg

---

## 1. Problem Statement
Given the `head` of a linked list and a value `x`, **partition it such that all nodes less than `x` come before nodes greater than or equal to `x`**.

You **should preserve the original relative order** of the nodes in each of the two partitions (stability).

### Examples
* **Example 1:** `head = [1, 4, 3, 2, 5, 2], x = 3` $\rightarrow$ Output: `[1, 2, 2, 4, 3, 5]`
* **Example 2:** `head = [2, 1], x = 2` $\rightarrow$ Output: `[1, 2]`

---

## 2. Key Intuition: Two Dummy Heads + Splice

Instead of swapping nodes across a single list:
1. Create two dummy heads: `beforeDummy` (for nodes with `curr->val < x`) and `afterDummy` (for nodes with `curr->val >= x`), along with tail pointers `beforeTail = &beforeDummy` and `afterTail = &afterDummy`.
2. Scan `curr = head`:
   * If `curr->val < x`: set `beforeTail->next = curr; beforeTail = curr;`.
   * Else: set `afterTail->next = curr; afterTail = curr;`.
   * Advance `curr = curr->next`.
3. **Terminate the `after` list (`afterTail->next = nullptr;`)** so an old tail node whose original `next` pointed to a smaller element doesn't create a cycle!
4. Connect `beforeTail->next = afterDummy.next;` and return `beforeDummy.next`.

---

## 3. Detailed Step-by-Step Walkthrough

Consider `head = [1, 4, 3, 2, 5, 2], x = 3`:
* `1 < 3` $\to$ `before`: `[1]`
* `4 >= 3` $\to$ `after`: `[4]`
* `3 >= 3` $\to$ `after`: `[4, 3]`
* `2 < 3` $\to$ `before`: `[1, 2]`
* `5 >= 3` $\to$ `after`: `[4, 3, 5]`
* `2 < 3` $\to$ `before`: `[1, 2, 2]`
* Set `afterTail->next = nullptr`, then splice `beforeTail->next = afterDummy.next` $\rightarrow$ **`[1, 2, 2, 4, 3, 5]`**.

---

## 4. C++ Solution ($O(N)$ Time, $O(1)$ Extra Space)

```cpp
class Solution {
public:
    ListNode* partition(ListNode* head, int x) {
        ListNode beforeDummy(0);
        ListNode afterDummy(0);

        ListNode* beforeTail = &beforeDummy;
        ListNode* afterTail = &afterDummy;

        ListNode* curr = head;
        while (curr != nullptr) {
            if (curr->val < x) {
                beforeTail->next = curr;
                beforeTail = curr;
            } else {
                afterTail->next = curr;
                afterTail = curr;
            }
            curr = curr->next;
        }

        // Prevent a cycle if the last node in `after` originally pointed back into `before`
        afterTail->next = nullptr;
        beforeTail->next = afterDummy.next;

        return beforeDummy.next;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N)$ — single linear pass over all N nodes.

**Space Complexity:** $O(1)$ — only two stack-allocated dummy nodes and four pointer variables.

## 6. Common Mistakes to Avoid

Forgetting afterTail->next = nullptr;: If the original tail was >= x and originally had a next pointer into a < x node, leaving afterTail->next non-null creates a cycle!

## 7. Interview Follow-Ups & Q&A

**Q:** Why does this preserve relative order automatically?

**A:** Because we append each matching node in arrival order to beforeTail or afterTail without reordering within either partition.
---
