---
title: Merge Two Sorted Lists
order: 46
subsection: "Linked Lists"
difficulty: Easy
leetcode: https://leetcode.com/problems/merge-two-sorted-lists/
tags: [dsa, cpp, faang-160, linked-list]
---

# LeetCode 21 — Merge Two Sorted Lists

**LeetCode:** [Merge Two Sorted Lists](https://leetcode.com/problems/merge-two-sorted-lists/)

## Problem

You are given the heads of two sorted linked lists `list1` and `list2`. Merge the two lists into one **sorted** list by splicing together the nodes of the first two lists, and return the head of the merged linked list.

**Example:**
```text
Input:  list1 = 1 -> 2 -> 4, list2 = 1 -> 3 -> 4
Output: 1 -> 1 -> 2 -> 3 -> 4 -> 4
Explanation: A stack-allocated dummy sentinel eliminates special head-initialization logic.
```

---

## Optimal Approach: Dummy Sentinel Head Pointer Interleaving

### 1. Core Intuition

Use a stack-allocated dummy sentinel `ListNode dummy(0)` and a trailing cursor `ListNode* tail = &dummy`:
1. While both `list1` and `list2` are non-null, attach the smaller head node to `tail->next` and advance that list's pointer along with `tail`.
2. Once either list becomes `nullptr`, attach the entire remaining non-empty list in $O(1)$ via `tail->next = list1 ? list1 : list2`.
3. Return `dummy.next`.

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
    ListNode* mergeTwoLists(ListNode* list1, ListNode* list2) {
        ListNode dummy(0);
        ListNode* tail = &dummy;

        while (list1 != nullptr && list2 != nullptr) {
            if (list1->val <= list2->val) {
                tail->next = list1;
                list1 = list1->next;
            } else {
                tail->next = list2;
                list2 = list2->next;
            }
            tail = tail->next;
        }

        tail->next = (list1 != nullptr) ? list1 : list2;
        return dummy.next;
    }
};
```

### 3. Detailed Dry Run

**Input:** `list1 = 1 -> 2 -> 4`, `list2 = 1 -> 3 -> 4`

- `1 <= 1` $\rightarrow$ attach `list1(1)`, `list1 = 2 -> 4`.
- `2 > 1` $\rightarrow$ attach `list2(1)`, `list2 = 3 -> 4`.
- `2 <= 3` $\rightarrow$ attach `list1(2)`, `list1 = 4`.
- `4 > 3` $\rightarrow$ attach `list2(3)`, `list2 = 4`.
- `4 <= 4` $\rightarrow$ attach `list1(4)`, `list1 = nullptr`.
- Loop ends; `tail->next = list2` (`4`).

**Final Output:** `1 -> 1 -> 2 -> 3 -> 4 -> 4`

### 4. Why This Works

Allocating `ListNode dummy(0)` on the stack gives `tail->next` a valid target before the first node is chosen and automatically cleans up when `mergeTwoLists` returns—zero heap overhead or memory leaks.

### 5. Important Edge Cases & Follow-Ups

- **One or both lists empty (`list1 = nullptr, list2 = 0`):** The `while` loop is skipped and `tail->next = list2` immediately returns `0`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n + m)$ | Advances one of the two list pointers on each iteration. |
| **Space** | $O(1)$ | Splices existing nodes in-place using a stack-allocated dummy node. |

> **Interview Pattern:** Stack-Allocated Dummy Sentinel (`ListNode dummy(0); ListNode* tail = &dummy;`). Standard technique whenever the head of a constructed linked list is not known upfront.
