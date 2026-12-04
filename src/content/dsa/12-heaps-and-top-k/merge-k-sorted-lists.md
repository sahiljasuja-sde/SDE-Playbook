---
title: Merge k Sorted Lists
order: 12
subsection: Heaps and Top K
tags: [dsa, cpp]
---

# Merge k Sorted Lists

## Problem statement

Merge k sorted singly linked lists into one sorted list.

## Constraints

k <= 10^4, total nodes <= 10^5.

## Intuition

Push the head of every nonempty list into a min-heap keyed by value. Pop the smallest and enqueue its successor.

## Concrete dry run

Lists [1->4->5], [1->3->4], [2->6]: pop 1 repeatedly to merge 1,1,2,3,...

## Edge cases

k=0, one list, equal values, empty lists.

## Proof / invariant sketch

The heap invariant always exposes the smallest unconsumed head, producing the globally sorted sequence.

## Complexity

Time O(N log k); extra space O(k).

## Optimal C++17/20 solution

```cpp
#include <queue>
#include <vector>
using namespace std;
struct ListNode{int val;ListNode*next;ListNode(int x):val(x),next(nullptr){}};

class Solution{
public:
 ListNode* mergeKLists(std::vector<ListNode*>& lists){auto cmp=[](ListNode*a,ListNode*b){return a->val>b->val;};std::priority_queue<ListNode*,std::vector<ListNode*>,decltype(cmp)> q(cmp);for(auto p:lists)if(p)q.push(p);ListNode dummy(0);auto tail=&dummy;while(!q.empty()){tail->next=q.top();q.pop();tail=tail->next;if(tail->next)q.push(tail->next);}return dummy.next;}
};
```
