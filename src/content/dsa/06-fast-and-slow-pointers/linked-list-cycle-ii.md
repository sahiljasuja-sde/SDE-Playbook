---
title: Linked List Cycle II
order: 6
subsection: Fast and Slow Pointers
tags: [dsa, cpp]
---

# Linked List Cycle II

## Problem statement

Given a linked list, return the node where the cycle begins, or `nullptr` if no cycle exists.

## Constraints

n <= 10^5; positions are pointer identities.

## Intuition

Use Floyd: meeting proves a cycle. Reset one pointer to head, advance both one step; they meet at the cycle entry.

## Concrete dry run

Head A -> B -> C -> D -> B: slow and fast meet at D, then reset one to A and both advance; the next meeting is B, the entry.

## Edge cases

No cycle, self-loop, and cycle beginning at head; output a pointer rather than an index.

## Proof / invariant sketch

The meeting distance and cycle-entry distance satisfy a standard equality modulo cycle length; resetting and advancing gives the entry.

## Complexity

Time O(n); extra space O(1).

## Optimal C++17/20 solution

```cpp
struct ListNode { int val; ListNode *next; ListNode(int x):val(x),next(nullptr){} };

class Solution {
public:
    ListNode *detectCycle(ListNode *head) {
        ListNode *slow=head,*fast=head;
        while(fast && fast->next){
            slow=slow->next; fast=fast->next->next;
            if(slow==fast){
                ListNode* entry=head;
                while(entry!=slow){entry=entry->next;slow=slow->next;}
                return entry;
            }
        }
        return nullptr;
    }
};
```
