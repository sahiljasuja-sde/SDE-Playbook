---
title: Middle of the Linked List
order: 6
subsection: Fast and Slow Pointers
tags: [dsa, cpp]
---

# Middle of the Linked List

## Problem statement

Return the middle node of a singly linked list; for even length, return the second middle.

## Constraints

n <= 10^5.

## Intuition

Slow advances one node while fast advances two. At fast exhaustion, slow is the requested middle.

## Concrete dry run

For `1-2-3-4-5-6`, slow lands on 3, fast reaches null; advance once more lands at 4, the second middle.

## Edge cases

Length 1; even length; no cycle.

## Proof / invariant sketch

Fast moves twice as far, so by the time it is past the end slow has passed floor(n/2), giving the second middle for even n.

## Complexity

Time O(n); extra space O(1).

## Optimal C++17/20 solution

```cpp
struct ListNode { int val; ListNode *next; ListNode(int x):val(x),next(nullptr){} };

class Solution {
public:
    ListNode* middleNode(ListNode* head) {
        ListNode *slow=head,*fast=head;
        while(fast && fast->next){slow=slow->next;fast=fast->next->next;}
        return slow;
    }
};
```
