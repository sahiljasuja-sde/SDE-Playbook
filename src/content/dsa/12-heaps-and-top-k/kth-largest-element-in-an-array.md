---
title: Kth Largest Element in an Array
order: 12
subsection: Heaps and Top K
tags: [dsa, cpp]
---

# Kth Largest Element in an Array

## Problem statement

Return the kth largest value in an unsorted array.

## Constraints

n <= 10^5.

## Intuition

Maintain a min-heap of the largest k values. The heap root is the kth largest.

## Concrete dry run

`[3,2,1,5,6,4]`, k=2: heap of largest 2 becomes `[5,6]` (conceptually) and root 5.

## Edge cases

k=1, k=n, duplicates, all equal.

## Proof / invariant sketch

Any value larger than heap root replaces it, leaving exactly k values not smaller than root, so root is the kth largest.

## Complexity

Time O(n log k); extra space O(k).

## Optimal C++17/20 solution

```cpp
#include <queue>
#include <vector>
using namespace std;

class Solution{
public:
 int findKthLargest(vector<int>& nums,int k){priority_queue<int,vector<int>,greater<int>> heap;for(int x:nums){heap.push(x);if((int)heap.size()>k)heap.pop();}return heap.top();}
};
```
