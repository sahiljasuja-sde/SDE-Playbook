---
title: Median of Two Sorted Arrays
order: 30
subsection: Binary Search
difficulty: Hard
leetcode: https://leetcode.com/problems/median-of-two-sorted-arrays/
tags: [dsa, cpp]
---

# Median of Two Sorted Arrays

**LeetCode:** [Median of Two Sorted Arrays](https://leetcode.com/problems/median-of-two-sorted-arrays/) · Hard

## Problem statement

Find the median of two sorted arrays without merging all elements.

## Constraints

m+n <= 2·10^6 in typical constraints; both arrays may be empty collectively? Usually at least one nonempty.

## Intuition

Binary-search the smaller array for a cut. Left sides have exactly half the combined elements and `leftA <= rightB` and `leftB <= rightA`.

## Concrete dry run

A `[1,3]`, B `[2]`: cut A at 1 gives left `[1]`, right `[3]`, leftB 2; median 2. If combined even, average the larger left and smaller right.

## Edge cases

Unequal lengths binary-search small array; empty array handled by sentinels; odd/even combined size differs.

## Proof / invariant sketch

A valid cut partitions the combined list into left and right halves, so the median is max-left or max-left plus min-right.

## Complexity

Time O(log(min(m,n))); extra space O(1).

## Optimal C++17/20 solution

```cpp
#include <vector>
#include <algorithm>
#include <climits>
using namespace std;

class Solution {
public:
    double findMedianSortedArrays(vector<int>& a, vector<int>& b) {
        if(a.size()>b.size()) return findMedianSortedArrays(b,a);
        int m=a.size(), n=b.size(), lo=0, hi=m;
        while(lo<=hi){
            int cutA=lo+(hi-lo)/2;
            int cutB=(m+n+1)/2-cutA;
            int leftA=cutA==0?INT_MIN:a[cutA-1];
            int rightA=cutA==m?INT_MAX:a[cutA];
            int leftB=cutB==0?INT_MIN:b[cutB-1];
            int rightB=cutB==n?INT_MAX:b[cutB];
            if(leftA<=rightB && leftB<=rightA){
                if((m+n)%2) return max(leftA,leftB);
                return (max(leftA,leftB)+min(rightA,rightB))/2.0;
            }
            if(leftA>rightB) hi=cutA-1; else lo=cutA+1;
        }
        return 0.0;
    }
};
```
