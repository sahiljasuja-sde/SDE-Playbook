---
title: Number of Islands
order: 14
subsection: Graphs: BFS, DFS, and Union Find
tags: [dsa, cpp]
---

# Number of Islands

## Problem statement

Count maximal groups of connected `1` cells in a 4-direction grid.

## Constraints

Rows and columns <= 300.

## Intuition

Flood-fill every unvisited land cell with DFS/BFS and increment one island.

## Concrete dry run

In `11110 / 11010 / 11000 / 00000`, one flood-fill covers first block, while the separate 1 would be another.

## Edge cases

All water, all land, isolated 1, 1×n.

## Proof / invariant sketch

Each filled component contains exactly one connected graph component; each unvisited land starts a new component.

## Complexity

Time O(RC); extra O(RC) worst recursive/visited or grid mutation.

## Optimal C++17/20 solution

```cpp
#include <vector>
#include <stack>
using namespace std;

class Solution{
public:
 int numIslands(vector<vector<char>>& g){int ans=0;for(int r=0;r<(int)g.size();++r)for(int c=0;c<(int)g[0].size();++c)if(g[r][c]=='1'){++ans;g[r][c]='0';stack<pair<int,int>> st;st.push({r,c});while(!st.empty()){auto [y,x]=st.top();st.pop();for(auto [dy,dx]:vector<pair<int,int>>{{1,0},{-1,0},{0,1},{0,-1}}){int y2=y+dy,x2=x+dx;if(y2>=0&&x2>=0&&y2<(int)g.size()&&x2<(int)g[0].size()&&g[y2][x2]=='1'){g[y2][x2]='0';st.push({y2,x2});}}}}return ans;}
};
```
