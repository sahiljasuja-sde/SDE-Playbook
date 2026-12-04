---
title: Single Number
order: 17
subsection: Greedy, Intervals, and Bit Manipulation
tags: [dsa, cpp]
---

# Single Number

## Problem statement

Find the element that appears once while every other element appears exactly twice.

## Constraints

n <= 3·10^4.

## Intuition

XOR all values. Equal pairs cancel and 0 XOR x = x.

## Concrete dry run

`[4,1,2,1,2]`: 4 xor 1 xor 2 xor 1 xor 2 = 4.

## Edge cases

Two duplicates plus one, negative values, n=1.

## Proof / invariant sketch

XOR is commutative and associative, and a pair x xor x = 0.

## Complexity

Time O(n); extra O(1).

## Optimal C++17/20 solution

```cpp
#include <vector>
using namespace std;

class Solution{
public:
 int singleNumber(vector<int>& nums){int ans=0;for(int x:nums)ans^=x;return ans;}
};
```
