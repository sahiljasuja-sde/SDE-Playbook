---
title: 0/1 Knapsack
order: 16
subsection: "Dynamic Programming - 0/1 Knapsack and Subset Sum"
tags: [dsa, cpp]
---

# 0/1 Knapsack

## Problem statement

Maximize value using each item at most once under a capacity.

## Constraints

n <= 1000 and capacity may be <= 10^4 in common variants.

## Intuition

Build `dp[c]` for capacity c, then iterate items and capacities downward to prevent reuse.

## Concrete dry run

Weights `[2,3,4]`, values `[3,4,5]`, capacity 5: item 1 and 3 gives value 8.

## Edge cases

Zero capacity, weight zero if allowed, item weight above capacity.

## Proof / invariant sketch

For a state c before item i, excluding and including it correspond to the maximum before/with each item, and downward c ensures each item once.

## Complexity

Time O(nW); extra O(W).

## Optimal C++17/20 solution

```cpp
#include <vector>
#include <algorithm>
using namespace std;

int knapsack01(vector<int>& wt,vector<int>& val,int W){vector<int> dp(W+1);for(int i=0;i<(int)wt.size();++i)for(int c=W;c>=wt[i];--c)dp[c]=max(dp[c],dp[c-wt[i]]+val[i]);return dp[W];}
```
