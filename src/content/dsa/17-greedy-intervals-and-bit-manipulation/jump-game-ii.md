---
title: Jump Game II
order: 17
subsection: Greedy, Intervals, and Bit Manipulation
tags: [dsa, cpp]
---

# Jump Game II

## Problem statement

Find the minimum jumps to reach the last index with each value giving maximum forward distance.

## Constraints

n <= 10^4.

## Intuition

Track current jump endpoint and farthest endpoint. Increment jumps when reaching the end of a current reach.

## Concrete dry run

`[2,3,1,1,4]`: jump to index 1, then its farthest is 4, total 2.

## Edge cases

n=1, zeros where still unreachable, largest element; standard guarantees a reachability.

## Proof / invariant sketch

Within one jump interval, every position is reachable at current jumps+1; the farthest endpoint of that interval is the next optimal frontier.

## Complexity

Time O(n); extra O(1).

## Optimal C++17/20 solution

```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution{
public:
 int jump(vector<int>& nums){int jumps=0,current=0,farthest=0;for(int i=0;i<(int)nums.size()-1;++i){farthest=max(farthest,i+nums[i]);if(i==current){++jumps;current=farthest;}}return jumps;}
};
```
