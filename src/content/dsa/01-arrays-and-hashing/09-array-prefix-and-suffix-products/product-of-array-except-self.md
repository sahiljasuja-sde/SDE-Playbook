---
title: Product of Array Except Self
order: 1
subsection: Array Prefix and Suffix Products
tags: [dsa, cpp]
---

# Product of Array Except Self

## Problem statement

Return an array `answer` where `answer[i]` is the product of all elements of `nums` except `nums[i]`, without using division.

## Constraints

n >= 1, often 32-bit integers; O(n) time and O(1) auxiliary space are expected.

## Intuition

A left-to-right pass accumulates products left of i. A right pass multiplies in products right of i.

## Concrete dry run

For `[1,2,3,4]`, left pass gives `[1,1,2,6]`; right pass using 4 yields `[24,12,8,6]`.

## Edge cases

Zeros are naturally handled because each pass still omits the current element; -32 overflow should follow the platform constraint.

## Proof / invariant sketch

After the left pass, answer[i] is the product strictly left of i; after the right pass it is also multiplied by every product strictly right.

## Complexity

Time O(n); extra space O(1) excluding the returned array.

## Optimal C++17/20 solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> productExceptSelf(vector<int>& nums) {
        vector<int> answer(nums.size(), 1);
        int left = 1;
        for (int i = 0; i < (int)nums.size(); ++i) {
            answer[i] = left;
            left *= nums[i];
        }
        int right = 1;
        for (int i = (int)nums.size() - 1; i >= 0; --i) {
            answer[i] *= right;
            right *= nums[i];
        }
        return answer;
    }
};
```
