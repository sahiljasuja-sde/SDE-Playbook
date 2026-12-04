---
title: Palindrome Linked List – LeetCode 234 (Easy)
order: 5
subsection: DSA
---

# Palindrome Linked List – LeetCode 234 (Easy)

* **LeetCode Link:** [LeetCode 234 – Palindrome Linked List](https://leetcode.com/problems/palindrome-linked-list/)
* **Section & Pattern:** Section A – Linked List | Pattern A1 – Fast & Slow Pointers + In-Place Reversal
* **Difficulty:** Easy
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Microsoft, Google, Meta, Apple, Bloomberg, Adobe

---

## 1. Problem Statement
Given the `head` of a singly linked list, return `true` if it is a **palindrome**, or `false` otherwise.

**Follow-up constraint:** Can you do it in **$O(N)$ time** and **$O(1)$ extra space**?

### Examples
* **Example 1:** `1 -> 2 -> 2 -> 1` $\rightarrow$ Output: `true`
* **Example 2:** `1 -> 2` $\rightarrow$ Output: `false`

---

## 2. Key Intuition

In a singly linked list, we cannot walk backward from the tail using `tail--`. To verify symmetry in **$O(1)$ space**, combine three core linked-list primitives:
1. **Find the Middle (Fast & Slow Pointers):** Locate `slow` at the midpoint (`fast = head`, `slow = head`).
   * For even length `1 -> 2 -> 2 -> 1`, `slow` lands at the second `2` (index 2).
   * For odd length `1 -> 2 -> 3 -> 2 -> 1`, `slow` lands at `3` (index 2); reversing from `slow` onward gives `1 -> 2 -> 3`, and comparing `p1` (`1->2->3`) with `p2` (`1->2->3`) handles the middle element cleanly.
2. **Reverse the Second Half In-Place:** Reverse the sublist starting at `slow` so pointers point inward toward the middle.
3. **Compare Both Halves:** Walk `p1` from `head` and `p2` from the reversed tail simultaneously while `p2 != nullptr`. If any values differ, return `false`. *(Optional good engineering practice: reverse the second half back before returning to restore the caller's list.)*

---

## 3. Detailed Step-by-Step Walkthrough

Consider `1 -> 2 -> 2 -> 1`:
1. **Find Middle:**
   * Start: `slow = 1`, `fast = 1`
   * Step 1: `slow = 2` (2nd node), `fast = 2` (3rd node)
   * Step 2: `slow = 2` (3rd node), `fast = nullptr` $\rightarrow$ loop ends with `slow` at the 3rd node (`2`).
2. **Reverse Second Half (`2 -> 1`):**
   * Reversing from `slow` produces `1 -> 2 -> nullptr`, returning `secondHalfHead = 1` (the original tail).
3. **Compare `firstHalf` (`1 -> 2`) and `secondHalf` (`1 -> 2`):**
   * Step 1: `p1->val (1) == p2->val (1)` $\rightarrow$ advance both.
   * Step 2: `p1->val (2) == p2->val (2)` $\rightarrow$ advance both (`p2` becomes `nullptr`).
   * Loop ends $\rightarrow$ return **`true`**.

---

## 4. C++ Solution (Optimal $O(1)$ Space + List Restoration)

```cpp
class Solution {
private:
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

public:
    bool isPalindrome(ListNode* head) {
        if (head == nullptr || head->next == nullptr) {
            return true;
        }

        // Step 1: Find middle of the linked list
        ListNode* slow = head;
        ListNode* fast = head;
        while (fast != nullptr && fast->next != nullptr) {
            slow = slow->next;
            fast = fast->next->next;
        }

        // Step 2: Reverse the second half starting from slow
        ListNode* secondHalfHead = reverseList(slow);

        // Step 3: Compare first half and reversed second half
        ListNode* p1 = head;
        ListNode* p2 = secondHalfHead;
        bool isPalin = true;
        while (p2 != nullptr) {
            if (p1->val != p2->val) {
                isPalin = false;
                break;
            }
            p1 = p1->next;
            p2 = p2->next;
        }

        // Step 4 (Best Practice): Restore original list structure
        reverseList(secondHalfHead);

        return isPalin;
    }
};

```

### Line-by-Line Explanation

while (p2 != nullptr): On odd-length lists (e.g., 1 -> 2 -> 3 -> 2 -> 1), slow lands on 3, so secondHalfHead is 1 -> 2 -> 3 -> nullptr (length 3), while p1 starts at 1 -> 2 -> 3 -> nullptr (since 3->next was set to nullptr during reversal). Both halves have identical length and terminate together.reverseList(secondHalfHead);: Restores the input list to its exact initial topology—interviewers at companies like Google and Microsoft love seeing non-destructive cleanup.

## 5. Complexity Analysis

**Time Complexity:** $O(N)$ — $O(N/2)$ to find middle + $O(N/2)$ to reverse + $O(N/2)$ to compare + $O(N/2)$ to restore.

**Space Complexity:** $O(1)$ — all pointer manipulations occur in-place.

## 6. Interview Follow-Ups & Q&A

**Q:** Why is a recursive solution not strictly $O(1)$ space?

**A:** Recursion uses $O(N)$ call-stack frames to compare from the tail back to the head, whereas in-place reversal uses $O(1)$ auxiliary memory.

**Q:** Is this $O(1)$ in-place approach thread-safe if another thread is reading the list concurrently?

**A:** No—temporarily mutating next pointers mid-check creates a data race under concurrent reads unless protected by a lock or replaced with an $O(N)$ stack/vector copy.
---

Reply **`next`** for **Batch 2** (completing **Pattern A1: Fast & Slow Pointers** with **#5 Reorder List (LC 143)**, **#6 Find the Duplicate Number (LC 287)**, **#7 Intersection of Two Linked Lists (LC 160)**, and **#8 Happy Number (LC 202)**)!
