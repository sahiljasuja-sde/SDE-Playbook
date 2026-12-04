---
title: Reorder List
order: 48
subsection: "Linked Lists"
difficulty: Medium
leetcode: https://leetcode.com/problems/reorder-list/
tags: [dsa, cpp, faang-160, linked-list, two-pointers]
---

# LeetCode 143 — Reorder List

**LeetCode:** [Reorder List](https://leetcode.com/problems/reorder-list/)

## Problem

Given the head of a singly linked list $L_0 \rightarrow L_1 \rightarrow \dots \rightarrow L_{n-1} \rightarrow L_n$, reorder it in-place to:
$$L_0 \rightarrow L_n \rightarrow L_1 \rightarrow L_{n-1} \rightarrow L_2 \rightarrow L_{n-2} \rightarrow \dots$$
You may **not** modify node values; only node pointers themselves may be changed.

**Example:**
```text
Input:  head = 1 -> 2 -> 3 -> 4 -> 5
Output: 1 -> 5 -> 2 -> 4 -> 3
Explanation: Split at the middle, reverse the second half, and zip-interleave both halves.
```

---

## Optimal Approach: Midpoint Split + In-Place Second-Half Reversal + Zip Interleave

### 1. Core Intuition

Compose three elementary $O(1)$-space linked list primitives:
1. **Find left-middle:** Initialize `slow = head, fast = head->next`. Advance `slow` by 1 and `fast` by 2 while `fast && fast->next`. Detach the second half: `ListNode* second = slow->next; slow->next = nullptr;`.
2. **Reverse second half:** Reverse `second` in-place so its head is $L_n$.
3. **Zip-interleave:** Alternate links between `first` ($L_0 \dots$) and `second` ($L_n \dots$) while `second != nullptr`.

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
    void reorderList(ListNode* head) {
        if (head == nullptr || head->next == nullptr) return;

        // 1. Find left-middle and split into two halves
        ListNode* slow = head;
        ListNode* fast = head->next;
        while (fast != nullptr && fast->next != nullptr) {
            slow = slow->next;
            fast = fast->next->next;
        }

        ListNode* second = slow->next;
        slow->next = nullptr;

        // 2. Reverse the second half in-place
        ListNode* prev = nullptr;
        while (second != nullptr) {
            ListNode* nxt = second->next;
            second->next = prev;
            prev = second;
            second = nxt;
        }

        // 3. Interleave first half and reversed second half
        ListNode* first = head;
        second = prev;
        while (second != nullptr) {
            ListNode* tmp1 = first->next;
            ListNode* tmp2 = second->next;

            first->next = second;
            second->next = tmp1;

            first = tmp1;
            second = tmp2;
        }
    }
};
```

### 3. Detailed Dry Run

**Input:** `1 -> 2 -> 3 -> 4 -> 5`

1. **Split:** `slow` stops at `3`. First half: `1 -> 2 -> 3 -> nullptr`; Second half: `4 -> 5 -> nullptr`.
2. **Reverse second:** `5 -> 4 -> nullptr`.
3. **Interleave:**
   - Iter 1: `1 -> 5 -> 2`, `first = 2`, `second = 4`.
   - Iter 2: `2 -> 4 -> 3`, `first = 3`, `second = nullptr`.
   - Loop ends (`second == nullptr`) $\rightarrow$ `1 -> 5 -> 2 -> 4 -> 3`.

**Final Output:** `1 -> 5 -> 2 -> 4 -> 3`

### 4. Why This Works

Starting `fast = head->next` ensures the first half always has length $\lceil n / 2 \rceil \ge \lfloor n / 2 \rfloor$, guaranteeing `first` always has a valid node to receive every element of `second` without creating cycles.

### 5. Important Edge Cases & Follow-Ups

- **Even-length list (`1 -> 2 -> 3 -> 4`):** Splits into `1 -> 2` and `3 -> 4`, reverses to `4 -> 3`, and interleaves into `1 -> 4 -> 2 -> 3`.
- **1 or 2 nodes (`1 -> 2`):** Guarded or handled cleanly with zero structural change.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Three sequential linear passes (find mid, reverse half, merge). |
| **Space** | $O(1)$ | Rewires nodes strictly in-place without an auxiliary vector or stack. |

> **Interview Pattern:** Split + Reverse + Zip Merge. Classic decomposition pattern for non-local linked list reordering under $O(1)$ space constraints.
