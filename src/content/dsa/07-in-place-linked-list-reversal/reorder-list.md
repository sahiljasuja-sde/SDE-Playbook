---
title: Reorder List
order: 7
subsection: In-place Linked-List Reversal
tags: [dsa, cpp]
---

# Reorder List

## Problem statement

Reorder `L0-L1-...-Ln-1-Ln` to `L0-Ln-L1-Ln-1-...` in-place.

## Constraints

n <= 10^5.

## Intuition

Find the middle, reverse the second half, then interleave one node from each half.

## Concrete dry run

`1-2-3-4-5`: reverse latter gives 5-4-3, interleave 1-5-2-4-3.

## Edge cases

Odd length keeps middle as final; even length consumes all; empty/single unchanged.

## Proof / invariant sketch

Middle and second-half reversal partition the list, and interleave visits nodes in the desired alternating order.

## Complexity

Time O(n); extra space O(1).

## Optimal C++17/20 solution

```cpp
struct ListNode { int val; ListNode *next; ListNode(int x):val(x),next(nullptr){} };

class Solution {
public:
    void reorderList(ListNode* head) {
        if(!head||!head->next) return;
        ListNode *slow=head,*fast=head;
        while(fast->next&&fast->next->next){slow=slow->next;fast=fast->next->next;}
        ListNode* second=slow->next;slow->next=nullptr;
        ListNode* prev=nullptr;
        while(second){ListNode* n=second->next;second->next=prev;prev=second;second=n;}
        second=prev;
        while(second){ListNode* n1=head->next,*n2=second->next;head->next=second;second->next=n1;head=n1;second=n2;}
    }
};
```
