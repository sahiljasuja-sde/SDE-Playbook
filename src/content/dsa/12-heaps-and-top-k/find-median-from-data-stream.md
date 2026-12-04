---
title: Find Median from Data Stream
order: 12
subsection: Heaps and Top K
tags: [dsa, cpp]
---

# Find Median from Data Stream

## Problem statement

Design a structure supporting number insertion and median lookup.

## Constraints

<= 5·10^4 calls.

## Intuition

Maintain a max-heap for the lower half and a min-heap for the upper half, rebalance so sizes differ by at most one.

## Concrete dry run

Add 1,2,3: lower `[1,2]`, upper `[3]`, median 2. Add 4: lower size 2, upper size 2, median `(2+3)/2=2.5`.

## Edge cases

Negative values, duplicates, large sequences, only one element.

## Proof / invariant sketch

Every lower value <= every upper value, and balancing makes the median exactly one or two heap roots.

## Complexity

Insertion O(log n) average/worst for heap; median O(1); extra O(n).

## Optimal C++17/20 solution

```cpp
#include <queue>
#include <vector>
using namespace std;

class MedianFinder{
 priority_queue<int> low;priority_queue<int,vector<int>,greater<int>> high;
public:
 void addNum(int x){if(low.empty()||x<=low.top())low.push(x);else high.push(x);if(low.size()>high.size()+1){high.push(low.top());low.pop();}else if(high.size()>low.size()){low.push(high.top());high.pop();}}
 double findMedian(){if(low.size()>high.size())return low.top();return (low.top()+high.top())/2.0;}
};
```
