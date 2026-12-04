---
title: Missing Number
order: 8
subsection: Cyclic Sort
tags: [dsa, cpp]
---

# Missing Number

## Problem statement

Given n distinct numbers in `[0,n]` but missing one, return the missing number.

## Constraints

n <= 10^4.

## Intuition

Place `nums[i]` at index `nums[i]`, then scan for the first index mismatch.

## Concrete dry run

`[3,0,1]`: swap 3 to index 3, array `[0,1,3]`, index 2 mismatch with 2 or 3? Actually scan gives index 2; value 2 missing.

## Edge cases

n=0, missing 0, missing n, fully ordered input.

## Proof / invariant sketch

Every remaining index i is in range and should contain i, so the first mismatch is the missing value.

## Complexity

Time O(n); extra space O(1).

## Optimal C++17/20 solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int missingNumber(vector<int>& nums) {
        int i=0,n=nums.size();
        while(i<n){if(nums[i]>=0&&nums[i]<n&&nums[nums[i]]!=nums[i]) swap(nums[i],nums[nums[i]]);else ++i;}
        for(i=0;i<n;++i) if(nums[i]!=i) return i;
        return n;
    }
};
```
