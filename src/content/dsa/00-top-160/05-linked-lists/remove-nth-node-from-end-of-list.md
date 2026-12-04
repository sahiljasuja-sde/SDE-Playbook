---
title: Remove Nth Node From End of List
order: 49
subsection: "Linked Lists"
difficulty: Medium
leetcode: https://leetcode.com/problems/remove-nth-node-from-end-of-list/
tags: [dsa, cpp, faang-160, linked-list, two-pointers]
---

# LeetCode 19 — Remove Nth Node From End of List

**LeetCode:** [Remove Nth Node From End of List](https://leetcode.com/problems/remove-nth-node-from-end-of-list/)

## Problem

Given the `head` of a linked list, remove the $n$-th node from the **end** of the list and return its head in **one pass**.

**Example:**
```text
Input:  head = 1 -> 2 -> 3 -> 4 -> 5, n = 2
Output: 1 -> 2 -> 3 -> 5
Explanation: Maintaining a fixed gap of n nodes between fast and slow lands slow directly before the target node.
```

---

## Optimal Approach: Dummy Head + Fixed-Gap Two-Pointer Offset

### 1. Core Intuition

To unlink a node in a singly linked list, we need a pointer to its **immediate predecessor**:
1. Create a stack-allocated dummy head `ListNode dummy(0, head)` so deleting the first node (`n == length`) follows the exact same code path as deleting an interior node.
2. Initialize both `fast = &dummy` and `slow = &dummy`.
3. Advance `fast` forward by `n` steps.
4. Advance both `fast` and `slow` together one step at a time until `fast->next == nullptr` (`fast` lands on the tail node, placing `slow` right before the $n$-th node from the end).
5. Bypass the target node via `slow->next = slow->next->next` and return `dummy.next`.

### 2. Optimal C++ Solution

```cpp
struct ListNode {
    int val;
    ListNode* next;
    ListNode() : val(0), next(nullptr) {}
    ListNode(int x) : val(x), next(nullptr) {}
    ListNode(int x, ListNode* next) : val(x), next(next) {}
};

class Solution {
public:
    ListNode* removeNthFromEnd(ListNode* head, int n) {
        ListNode dummy(0, head);
        ListNode* fast = &dummy;
        ListNode* slow = &dummy;

        for (int i = 0; i < n; ++i) {
            fast = fast->next;
        }

        while (fast->next != nullptr) {
            fast = fast->next;
            slow = slow->next;
        }

        slow->next = slow->next->next;
        return dummy.next;
    }
};
```

### 3. Detailed Dry Run

**Input:** `1 -> 2 -> 3 -> 4 -> 5`, `n = 2`

- `dummy -> 1 -> 2 -> 3 -> 4 -> 5`.
- Advance `fast` `2` steps: `fast = 2`, `slow = dummy`.
- Advance together until `fast->next == nullptr`:
  - Step 1: `fast = 3, slow = 1`
  - Step 2: `fast = 4, slow = 2`
  - Step 3: `fast = 5, slow = 3` (`5->next == nullptr`, stop).
- `slow->next = slow->next->next` (`3->next = 5`), unlinking `4`.

**Final Output:** `1 -> 2 -> 3 -> 5`

### 4. Why This Works

Maintaining a constant invariant distance `dist(slow, fast) == n` means that when `fast` sits at distance `0` from the tail, `slow` sits at distance `n` from the tail—i.e., directly preceding the node at distance `n - 1` from the tail.

### 5. Important Edge Cases & Follow-Ups

- **Removing the head node (`head = 1 -> 2, n = 2`):** `fast` advances to `2`, the `while` loop runs 0 times, `slow` remains at `&dummy`, and `dummy.next` becomes `2`.
- **Single-node list (`head = 1, n = 1`):** `dummy.next` becomes `nullptr` and returns `nullptr`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(L)$ | Single pass where `fast` visits each of the $L$ nodes once. |
| **Space** | $O(1)$ | Uses only a stack-allocated dummy node and two pointers. |

> **Interview Pattern:** Fixed-Gap Lookahead Pointers + Dummy Sentinel (`dist(slow, fast) == n`). Eliminates both two-pass length counting and head-deletion edge cases.
