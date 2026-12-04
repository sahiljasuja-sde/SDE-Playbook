---
title: Merge Intervals
order: 17
subsection: Greedy, Intervals, and Bit Manipulation
tags: [dsa, cpp]
---

# Merge Intervals

## Problem statement

Merge all overlapping closed intervals and return disjoint sorted intervals.

## Constraints

n <= 10^4.

## Intuition

Sort by start, extend the last interval while the next start <= last end, otherwise append.

## Concrete dry run

`[1,3],[2,6],[8,10],[15,18]` becomes `[1,6],[8,10],[15,18]`.

## Edge cases

Nested intervals, touching intervals, duplicates, empty input.

## Proof / invariant sketch

Sorting makes every interval that can overlap the current one contiguous. Extending to the maximum end captures all overlaps.

## Complexity

Time O(n log n); extra O(n).

## Optimal C++17/20 solution

```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution{
public:
 vector<vector<int>> merge(vector<vector<int>>& intervals){sort(intervals.begin(),intervals.end(),[](auto&a,auto&b){return a[0]<b[0];});vector<vector<int>> ans;if(intervals.empty())return ans;for(auto&i:intervals){if(ans.empty()||i[0]>ans.back()[1])ans.push_back(i);else ans.back()[1]=max(ans.back()[1],i[1]);}return ans;}
};
```
