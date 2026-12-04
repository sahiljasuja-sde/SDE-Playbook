---
title: Reverse Linked List
order: 7
subsection: In-place Linked-List Reversal
tags: [dsa, cpp]
---

# Reverse Linked List

## Problem statement

Reverse a singly linked list and return the new head.

## Constraints

n <= 10^5.

## Intuition

Iterate with `prev`, `curr`, and saved `next`; redirect curr.next to prev.

## Concrete dry run

`1->2->3->null`: curr 1 saves 2 and redirects to null, then 2->1, then 3->2, return 3.

## Edge cases

Empty list, one node, no recursion stack.

## Proof / invariant sketch

After each iteration the prefix is reversed and curr advances through the unchanged suffix because next was saved.

## Complexity

Time O(n); extra space O(1).

## Optimal C++17/20 solution

```cpp
struct ListNode { int val; ListNode *next; ListNode(int x):val(x),next(nullptr){} };

class Solution {
public:
    ListNode* reverseList(ListNode* head) {
        ListNode* prev=nullptr;
        while(head){ListNode* next=head->next;head->next=prev;prev=head;head=next;}
        return prev;
    }
};
```
