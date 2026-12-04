---
title: Subsets
order: 13
subsection: Backtracking
tags: [dsa, cpp]
---

# Subsets

## Problem statement

Return all subsets of a list of distinct integers.

## Constraints

n <= 10; values may be negative or duplicate if the variant permits.

## Intuition

At each index choose to include or exclude it, or iterate add-index.

## Concrete dry run

`[1,2,3]`: include 1 then 2 then 3 produces 8 combinations; exclude choices produce the rest.

## Edge cases

Empty input is `[[]]`; duplicate variants require sorting and skipping the same choice at a level.

## Proof / invariant sketch

Every binary include/exclude decision sequence defines one subset, and all 2^n sequences are explored.

## Complexity

Time O(n2^n); extra space O(n) recursion plus output.

## Optimal C++17/20 solution

```cpp
#include <vector>
using namespace std;

class Solution{
 vector<vector<int>> ans;vector<int> cur;
 void dfs(vector<int>& nums,int i){if(i==(int)nums.size()){ans.push_back(cur);return;}cur.push_back(nums[i]);dfs(nums,i+1);cur.pop_back();dfs(nums,i+1);} 
public:
 vector<vector<int>> subsets(vector<int>& nums){dfs(nums,0);return ans;}
};
```
