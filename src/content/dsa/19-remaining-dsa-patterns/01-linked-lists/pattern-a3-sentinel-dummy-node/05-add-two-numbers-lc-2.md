---
title: Add Two Numbers – LeetCode 2 (Medium)
order: 6
subsection: DSA
---

# Add Two Numbers – LeetCode 2 (Medium)

* **LeetCode Link:** [LeetCode 2 – Add Two Numbers](https://leetcode.com/problems/add-two-numbers/)
* **Section & Pattern:** Section A – Linked List | Pattern A3 – Sentinel (Dummy) Node + Carry Propagation
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Microsoft, Google, Meta, Apple, Bloomberg, Adobe, Uber

---

## 1. Problem Statement
You are given two **non-empty** linked lists representing two non-negative integers. The digits are stored in **reverse order**, and each of their nodes contains a **single digit**.

Add the two numbers and return the sum as a **linked list** (also in reverse order). You may assume the two numbers do not contain any leading zero, except the number `0` itself.

### Examples
* **Example 1:** `l1 = [2, 4, 3]` (`342`) + `l2 = [5, 6, 4]` (`465`) $= 807 \rightarrow$ Output: `[7, 0, 8]`
* **Example 2:** `l1 = [0], l2 = [0]` $\rightarrow$ Output: `[0]`
* **Example 3:** `l1 = [9, 9, 9, 9, 9, 9, 9], l2 = [9, 9, 9, 9]` $\rightarrow$ Output: `[8, 9, 9, 9, 0, 0, 0, 1]`

---

## 2. Key Intuition: Digit-by-Digit Addition with `carry`

Because digits are stored in **reverse order** (ones place first), we can add digit-by-digit from left to right using a dummy head and `carry = 0`:
1. While `l1 != nullptr || l2 != nullptr || carry != 0`:
   * Start with `sum = carry`.
   * If `l1 != nullptr`, add `l1->val` and advance `l1 = l1->next`.
   * If `l2 != nullptr`, add `l2->val` and advance `l2 = l2->next`.
   * Compute `carry = sum / 10` and `digit = sum % 10`.
   * Append `new ListNode(digit)` to `curr->next`, advancing `curr = curr->next`.
2. Return `dummy.next`.

---

## 3. Detailed Step-by-Step Walkthrough

Consider `l1 = 2 -> 4 -> 3` (`342`) and `l2 = 5 -> 6 -> 4` (`465`):
* **Step 1:** `sum = 0 + 2 + 5 = 7` $\implies$ `digit = 7`, `carry = 0`. Node `7` added.
* **Step 2:** `sum = 0 + 4 + 6 = 10` $\implies$ `digit = 0`, `carry = 1`. Node `0` added.
* **Step 3:** `sum = 1 + 3 + 4 = 8` $\implies$ `digit = 8`, `carry = 0`. Node `8` added.
* All pointers null and `carry == 0` $\implies$ loop terminates. Result: **`7 -> 0 -> 8`**.

---

## 4. C++ Solution ($O(\max(M, N))$ Time and Space)

```cpp
class Solution {
public:
    ListNode* addTwoNumbers(ListNode* l1, ListNode* l2) {
        ListNode dummy(0);
        ListNode* curr = &dummy;
        int carry = 0;

        while (l1 != nullptr || l2 != nullptr || carry != 0) {
            int sum = carry;

            if (l1 != nullptr) {
                sum += l1->val;
                l1 = l1->next;
            }
            if (l2 != nullptr) {
                sum += l2->val;
                l2 = l2->next;
            }

            carry = sum / 10;
            curr->next = new ListNode(sum % 10);
            curr = curr->next;
        }

        return dummy.next;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(\max(M, N))$ where $M$ and $N$ are the lengths of l1 and l2 (plus at most 1 extra node if final carry == 1).

**Space Complexity:** $O(\max(M, N))$ for the output linked list (O(1) auxiliary working variables).

## 6. Common Mistakes to Avoid

- **Exiting the loop when both l1 and l2 become nullptr while carry > 0:** For example, [5] + [5] needs an extra node 1 ([0, 1]). Keeping || carry != 0 in the loop condition handles final carry cleanly
- **Converting lists to int or long long:** Fails immediately on lists with up to 100 digits.

## 7. Interview Follow-Ups & Q&A

**Q:** How would you solve this if digits were stored in forward (most-significant-first) order (LeetCode 445)?

**A:**
- **Push digits of l1 and l2 onto two std:** :stack<int>s so the least-significant digits pop first, add with carry, and prepend new nodes (head insertion) from right to left

---
