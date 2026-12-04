---
title: Combination Sum
order: 13
subsection: Backtracking
tags: [dsa, cpp]
---

# Combination Sum

## Problem statement

Find all unique combinations of candidate values that sum to target; a candidate may be reused.

## Constraints

Candidates distinct in canonical variant; target <= 500.

## Intuition

DFS by remaining total and start index. Include a candidate and stay at the same index, or move on.

## Concrete dry run

For `2,3,6,7`, target 7: 2+2+3 and 7 are solutions.

## Edge cases

Target 0, candidate > target, repeated candidates, duplicates in the input variant.

## Proof / invariant sketch

The start index prevents permutations and a remaining nonpositive prune stops sums above target.

## Complexity

Time exponential in output/target; extra O(target) recursion.

## Optimal C++17/20 solution

```cpp
#include <vector>
using namespace std;

class Solution{
 vector<vector<int>> ans;vector<int> cur;
 void dfs(vector<int>& c,int start,int remain){if(remain==0){ans.push_back(cur);return;}for(int i=start;i<(int)c.size();++i){if(c[i]>remain)break;cur.push_back(c[i]);dfs(c,i,remain-c[i]);cur.pop_back();}}
public:
 vector<vector<int>> combinationSum(vector<int>& candidates,int target){sort(candidates.begin(),candidates.end());dfs(candidates,0,target);return ans;}
};
```
