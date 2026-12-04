---
title: Reverse Linked List II – LeetCode 92 (Medium)
order: 3
subsection: DSA
---

# Reverse Linked List II – LeetCode 92 (Medium)

* **LeetCode Link:** [LeetCode 92 – Reverse Linked List II](https://leetcode.com/problems/reverse-linked-list-ii/)
* **Section & Pattern:** Section A – Linked List | Pattern A2 – In-Place Reversal + Dummy Node
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Microsoft, Google, Meta, Bloomberg, Apple

---

## 1. Problem Statement
Given the `head` of a singly linked list and two integers `left` and `right` where `1 <= left <= right <= n` (1-indexed), **reverse the nodes of the list from position `left` to position `right`**, and return the **reordered list**.

### Examples
* **Example 1:** `head = [1, 2, 3, 4, 5], left = 2, right = 4` $\rightarrow$ Output: `[1, 4, 3, 2, 5]`
* **Example 2:** `head = [5], left = 1, right = 1` $\rightarrow$ Output: `[5]`

---

## 2. Key Intuition

Use a **dummy node** (`dummy.next = head`) so even `left == 1` has a valid predecessor node `beforeLeft`:
1. Advance `beforeLeft` `left - 1` steps from `&dummy` to reach the node immediately **before** position `left`.
2. Let `subHead = beforeLeft->next` (the node at 1-indexed position `left`). After reversing `right - left + 1` nodes:
   * The reversed segment's new head is `prev`.
   * The reversed segment's new tail is `subHead` (its `next` pointer now points to `curr`, the first node after `right`).
3. Stitch the three pieces back together:
   * `beforeLeft->next = prev;`
   * `subHead->next = curr;`

---

## 3. Detailed Step-by-Step Walkthrough

Consider `1 -> 2 -> 3 -> 4 -> 5`, `left = 2`, `right = 4` (`right - left + 1 = 3` nodes to reverse):
1. `beforeLeft` moves `1` step from `dummy` $\rightarrow$ lands on node `1`.
2. `subHead = beforeLeft->next` (node `2`). Initialize `prev = nullptr`, `curr = 2`.
3. Reverse `3` nodes (`count = 0, 1, 2`):
   * Step 1: `2->next = nullptr`, `prev = 2`, `curr = 3`.
   * Step 2: `3->next = 2`, `prev = 3`, `curr = 4`.
   * Step 3: `4->next = 3`, `prev = 4`, `curr = 5`.
4. Stitch boundaries:
   * `beforeLeft->next = prev` (`1 -> 4`)
   * `subHead->next = curr` (`2 -> 5`)
5. Result: `1 -> 4 -> 3 -> 2 -> 5`.

---

## 4. C++ Solution (Single-Pass, $O(1)$ Space)

```cpp
class Solution {
public:
    ListNode* reverseBetween(ListNode* head, int left, int right) {
        if (head == nullptr || left == right) {
            return head;
        }

        ListNode dummy(0);
        dummy.next = head;

        // Step 1: Move `beforeLeft` to node at position (left - 1)
        ListNode* beforeLeft = &dummy;
        for (int i = 0; i < left - 1; ++i) {
            beforeLeft = beforeLeft->next;
        }

        // Step 2: Reverse (right - left + 1) nodes starting at `beforeLeft->next`
        ListNode* subHead = beforeLeft->next;
        ListNode* prev = nullptr;
        ListNode* curr = subHead;
        int stepsToReverse = right - left + 1;

        for (int i = 0; i < stepsToReverse; ++i) {
            ListNode* nextTemp = curr->next;
            curr->next = prev;
            prev = curr;
            curr = nextTemp;
        }

        // Step 3: Reconnect prefix and suffix
        beforeLeft->next = prev;
        subHead->next = curr;

        return dummy.next;
    }
};

```

### Line-by-Line Explanation

ListNode dummy(0); dummy.next = head;: Ensures beforeLeft is always non-null even when left == 1.int stepsToReverse = right - left + 1;: Inclusive range [left, right] contains right - left + 1 nodes.beforeLeft->next = prev; subHead->next = curr;: Connects the node before left to the new front (prev) and connects the old left node (subHead, now the tail of the reversed block) to the remainder starting at curr.

## 5. Complexity Analysis

**Time Complexity:** $O(N)$ — traverses at most right nodes in a single pass.

**Space Complexity:** $O(1)$ — constant pointer variables.

## 6. Common Mistakes to Avoid

- **Using right - left instead of right - left + 1:** A range [2, 4] includes positions 2, 3, 4 (4 - 2 + 1 = 3 nodes)
- **Forgetting subHead->next = curr;:** Leaves the reversed sublist disconnected from the suffix after right.

## 7. Interview Follow-Ups & Q&A

**Q:** How does this generalize to reversing in blocks of size k across the entire list?

**A:** That is LeetCode 25 (Reverse Nodes in k-Group)—we repeat the check-for-k-nodes, reverse-k-nodes, and boundary-stitching cycle across the list

---
