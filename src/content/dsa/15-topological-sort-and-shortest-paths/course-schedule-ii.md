---
title: Course Schedule II
order: 15
subsection: Topological Sort and Shortest Paths
tags: [dsa, cpp]
---

# Course Schedule II

## Problem statement

Given prerequisites, return a valid course order or empty if a cycle exists.

## Constraints

n <= 2000.

## Intuition

Build indegrees and adjacency, push zero-indegree courses into a queue, then remove edges.

## Concrete dry run

For 4 and edges (1,0),(2,0),(3,1),(3,2): 0,1,2,3 is a valid Kahn ordering.

## Edge cases

No prerequisites, self-loop, disconnected DAG.

## Proof / invariant sketch

A Kahn queue repeatedly removes sources; a course is emitted only after every prerequisite, and all nodes emit iff DAG.

## Complexity

Time O(n+e); extra O(n+e).

## Optimal C++17/20 solution

```cpp
#include <vector>
#include <queue>
using namespace std;

class Solution{
public:
 vector<int> findOrder(int n,vector<vector<int>>& prerequisites){vector<vector<int>> g(n);vector<int> indeg(n);for(auto&e:prerequisites){g[e[1]].push_back(e[0]);++indeg[e[0]];}queue<int>q;for(int i=0;i<n;++i)if(indeg[i]==0)q.push(i);vector<int>ans;while(!q.empty()){int u=q.front();q.pop();ans.push_back(u);for(int v:g[u])if(--indeg[v]==0)q.push(v);}return ans.size()==n?ans:vector<int>{};}
};
```
