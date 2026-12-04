---
title: Reverse Nodes in k Group
order: 7
subsection: In-place Linked-List Reversal
tags: [dsa, cpp]
---

# Reverse Nodes in k Group

## Problem statement

Reverse nodes in groups of k in-place; if fewer than k remain, leave them unchanged.

## Constraints

n <= 5000 often; k >= 1 and k <= length of list variant.

## Intuition

At each group boundary verify k nodes exist, reverse that segment, and reconnect to the preceding segment.

## Concrete dry run

`1-2-3-4-5`, k=2: 2-1-4-3-5; k=3 would give 3-2-1-4-5.

## Edge cases

k=1 leaves unchanged; k greater than n leaves unchanged; exact full last group reverses.

## Proof / invariant sketch

A lookahead verifies group length, while local reversal preserves the original next boundary for the next group.

## Complexity

Time O(n); extra space O(1).

## Optimal C++17/20 solution

```cpp
struct ListNode { int val; ListNode *next; ListNode(int x):val(x),next(nullptr){} };

class Solution {
public:
    ListNode* reverseKGroup(ListNode* head, int k) {
        ListNode dummy(0); dummy.next=head; ListNode* before=&dummy;
        while(true){
            ListNode* end=before;
            for(int i=0;i<k && end;++i) end=end->next;
            if(!end) break;
            ListNode* start=before->next,*next=end->next;
            ListNode* prev=next,*cur=start;
            while(cur!=next){ListNode* temp=cur->next;cur->next=prev;prev=cur;cur=temp;}
            before->next=end; before=start;
        }
        return dummy.next;
    }
};
```
