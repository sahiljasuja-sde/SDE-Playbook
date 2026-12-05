---
title: Remove Duplicates from Sorted List II – LeetCode 82 (Medium)
order: 5
subsection: DSA
---

# Remove Duplicates from Sorted List II – LeetCode 82 (Medium)

* **LeetCode Link:** [LeetCode 82 – Remove Duplicates from Sorted List II](https://leetcode.com/problems/remove-duplicates-from-sorted-list-ii/)
* **Section & Pattern:** Section A – Linked List | Pattern A3 – Sentinel (Dummy) Node
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Microsoft, Google, Meta, Bloomberg, Apple

---

## 1. Problem Statement
Given the `head` of a **sorted linked list**, **delete all nodes that have duplicate numbers**, leaving **only distinct numbers** from the original list (i.e., if a value appears more than once, **none** of its copies remain).

Return the linked list **sorted** as well.

### Examples
* **Example 1:** `head = [1, 2, 3, 3, 4, 4, 5]` $\rightarrow$ `3` and `4` appear multiple times and are completely removed $\rightarrow$ Output: `[1, 2, 5]`
* **Example 2:** `head = [1, 1, 1, 2, 3]` $\rightarrow$ `1` is completely removed $\rightarrow$ Output: `[2, 3]`

---

## 2. Key Intuition: Dummy Predecessor + Skip Entire Duplicate Run

Because duplicate values are **adjacent** in a sorted list and even `head` might be deleted (e.g., `[1, 1, 2]`), a `dummy` node before `head` with `prev = &dummy` and `curr = head` is ideal:
1. At `curr`, check if `curr->next != nullptr && curr->val == curr->next->val`:
   * **If true (duplicate run):** Record `int dupVal = curr->val;` and advance `curr` past **every** node with `curr->val == dupVal` (`while (curr != nullptr && curr->val == dupVal) curr = curr->next;`). Then link `prev->next = curr;` (leaving `prev` in place because `curr` itself might start another duplicate run!).
   * **If false (`curr` is unique so far):** Advance `prev = curr; curr = curr->next;`.
2. Return `dummy.next`.

---

## 3. Detailed Step-by-Step Walkthrough

Consider `1 -> 2 -> 3 -> 3 -> 4 -> 4 -> 5`:
* `prev = dummy`, `curr = 1`: `1 != 2` (unique) $\to$ `prev = 1`, `curr = 2`.
* `prev = 1`, `curr = 2`: `2 != 3` (unique) $\to$ `prev = 2`, `curr = 3`.
* `prev = 2`, `curr = 3`: `3 == 3` (duplicate!) $\to$ skip all `3`s so `curr` lands on `4`; `2->next = 4` (`prev` stays `2`).
* `prev = 2`, `curr = 4`: `4 == 4` (duplicate!) $\to$ skip all `4`s so `curr` lands on `5`; `2->next = 5` (`prev` stays `2`).
* `prev = 2`, `curr = 5`: `5` has no `next` (unique) $\to$ `prev = 5`, `curr = nullptr`.
* Loop ends $\to$ return `dummy.next` (`1 -> 2 -> 5`).

---

## 4. C++ Solution ($O(N)$ Time, $O(1)$ Space)

```cpp
class Solution {
public:
    ListNode* deleteDuplicates(ListNode* head) {
        ListNode dummy(0);
        dummy.next = head;

        ListNode* prev = &dummy;
        ListNode* curr = head;

        while (curr != nullptr) {
            if (curr->next != nullptr && curr->val == curr->next->val) {
                int dupVal = curr->val;
                while (curr != nullptr && curr->val == dupVal) {
                    curr = curr->next;
                }
                prev->next = curr;
            } else {
                prev = curr;
                curr = curr->next;
            }
        }

        return dummy.next;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N)$ — each node is visited once by curr.

**Space Complexity:** $O(1)$ — constant pointer storage.

## 6. Common Mistakes to Avoid

Advancing prev = curr when curr starts a duplicate block: If you advance prev before skipping duplicates, prev points to a node that should have been deleted. Keep prev fixed until curr is confirmed unique.

## 7. Interview Follow-Ups & Q&A

**Q:** How does this differ from LeetCode 83 (Remove Duplicates from Sorted List I)?

**A:** LC 83 keeps one copy of each duplicate value, whereas LC 82 deletes all copies of any repeated value.
---

Reply **`next`** for **Batch 6** (completing **Pattern A3** with **#5 Add Two Numbers (LC 2)** and **#6 Copy List with Random Pointer (LC 138)**, plus starting **Section B: Monotonic Stack — Pattern B1: Next / Previous Greater or Smaller Element**)!
