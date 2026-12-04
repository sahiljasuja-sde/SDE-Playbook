---
title: Rotting Oranges
order: 14
subsection: Graphs: BFS, DFS, and Union Find
tags: [dsa, cpp]
---

# Rotting Oranges

## Problem statement

Count minutes until every fresh orange becomes rotten; return -1 if impossible.

## Constraints

Rows and cols <= 10.

## Intuition

Multi-source BFS: seed every rotten orange and process all grid cells in one minute breadth ring at a time.

## Concrete dry run

With rot at `(1,1)` and fresh adjacent, minute 1 infects neighbors, then their neighbors in minute 2.

## Edge cases

No fresh oranges returns 0; isolated fresh orange returns -1; no rotten starts.

## Proof / invariant sketch

A BFS level is exactly the shortest distance in minutes from all initial rotten sources.

## Complexity

Time O(RC); extra O(RC).

## Optimal C++17/20 solution

```cpp
#include <vector>
#include <queue>
using namespace std;

class Solution{
public:
 int orangesRotting(vector<vector<int>>& g){int fresh=0,minutes=0;queue<pair<int,int>> q;for(int r=0;r<(int)g.size();++r)for(int c=0;c<(int)g[0].size();++c){if(g[r][c]==1)++fresh;if(g[r][c]==2)q.push({r,c});}while(!q.empty()&&fresh){minutes++;int z=q.size();while(z--){auto [r,c]=q.front();q.pop();for(auto [dr,dc]:vector<pair<int,int>>{{1,0},{-1,0},{0,1},{0,-1}}){int y=r+dr,x=c+dc;if(y>=0&&x>=0&&y<(int)g.size()&&x<(int)g[0].size()&&g[y][x]==1){g[y][x]=2;--fresh;q.push({y,x});}}}}return fresh?-1:minutes;}
};
```
