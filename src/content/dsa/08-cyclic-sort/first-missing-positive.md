---
title: First Missing Positive
order: 8
subsection: Cyclic Sort
tags: [dsa, cpp]
---

# First Missing Positive

## Problem statement

Return the smallest positive integer absent from `nums`.

## Constraints

n <= 10^5; 32-bit integers.

## Intuition

Place each positive value x <= n at index x-1, then scan for the first mismatch.

## Concrete dry run

`[3,4,-1,1]`: place 3 at 2, 4 at 3, -1 skip, 1 at 0; `[1,-1,3,4]` mismatch index 1 so 2.

## Edge cases

All n positive, only negatives, integer 0, `n=1`; use 64-bit swap? swaps with ints.

## Proof / invariant sketch

Only `[1,n]` can fill the answer; the first index i not holding i+1 is the smallest missing positive.

## Complexity

Time O(n); extra space O(1).

## Optimal C++17/20 solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int firstMissingPositive(vector<int>& nums) {
        int i=0,n=nums.size();
        while(i<n){if(nums[i]>0&&nums[i]<=n&&nums[nums[i]-1]!=nums[i]) swap(nums[i],nums[nums[i]-1]);else ++i;}
        for(i=0;i<n;++i) if(nums[i]!=i+1) return i+1;
        return n+1;
    }
};
```
