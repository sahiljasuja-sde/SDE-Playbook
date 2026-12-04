---
title: Find All Duplicates in an Array
order: 8
subsection: Cyclic Sort
tags: [dsa, cpp]
---

# Find All Duplicates in an Array

## Problem statement

Find every value that appears twice in an array containing values from 1 to n.

## Constraints

n <= 10^5; no value appears more than twice.

## Intuition

Cyclic-sort positives to index value-1, or mark the corresponding index by sign. Sign marking is simpler.

## Concrete dry run

`[4,3,2,7,8,2,3,1]`: index 1 becomes negative from second 2; index 2 negative from second 3; return `[2,3]`.

## Edge cases

1, n, already sorted; values outside range not part of this contract.

## Proof / invariant sketch

The sign of index v-1 is changed once by the first v and is negative before the second, so the second visit detects v.

## Complexity

Time O(n); extra space O(1) excluding output.

## Optimal C++17/20 solution

```cpp
#include <vector>
#include <cmath>
using namespace std;

class Solution {
public:
    vector<int> findDuplicates(vector<int>& nums) {
        vector<int> answer;
        for(int x:nums){int i=abs(x)-1;if(nums[i]<0) answer.push_back(i+1);else nums[i]=-nums[i];}
        return answer;
    }
};
```
