---
title: Find the Duplicate Number
order: 6
subsection: Fast and Slow Pointers
tags: [dsa, cpp]
---

# Find the Duplicate Number

## Problem statement

Given n+1 integers in `[1,n]`, find the duplicate number without modifying the array permanently and using O(1) extra space.

## Constraints

n <= 10^5; exactly one duplicate may have multiple appearances.

## Intuition

Treat values as directed indices `i -> nums[i]`; use cycle detection, then find the entry whose value labels duplicate.

## Concrete dry run

`[1,3,4,2,2]`: sequence 0->1->3->2->4->2 contains cycle entry 2, and value 2 is duplicate.

## Edge cases

A unique duplicate, minimum 1, maximum n, and no 0 values; modifying the input is avoidable.

## Proof / invariant sketch

The functional graph has one tail/cycle because 0 is a start and duplicate indegree creates a cycle; Floyd entry is the duplicate value.

## Complexity

Time O(n); extra space O(1).

## Optimal C++17/20 solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int findDuplicate(vector<int>& nums) {
        int slow=nums[0], fast=nums[0];
        do{slow=nums[slow];fast=nums[nums[fast]];}while(slow!=fast);
        slow=nums[0];
        while(slow!=fast){slow=nums[slow];fast=nums[fast];}
        return slow;
    }
};
```
