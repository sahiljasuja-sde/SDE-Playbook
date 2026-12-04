---
title: Number of Connected Components via DSU
order: 14
subsection: Graphs: BFS, DFS, and Union Find
tags: [dsa, cpp]
---

# Number of Connected Components via DSU

## Problem statement

Count connected components in an n-node undirected graph given n and an edge list.

## Constraints

n <= 2000, edges <= 10^4.

## Intuition

Initialize a DSU parent for every node. Union each edge and decrement components when roots differ.

## Concrete dry run

n=5 edges 0-1,1-2,3-4: two unions join 0-2, one joins 3-4, components=2.

## Edge cases

No edges n, self-loops, duplicate edges.

## Proof / invariant sketch

Each root differs from exactly one component, and a successful union merges exactly two components.

## Complexity

Time O((n+E)α(n)); extra O(n).

## Optimal C++17/20 solution

```cpp
#include <vector>
using namespace std;

class Solution{
 vector<int> p,sz;
 int find(int x){return p[x]==x?x:p[x]=find(p[x]);}
public:
 int countComponents(int n,vector<vector<int>>& edges){p.resize(n);sz.assign(n,1);for(int i=0;i<n;++i)p[i]=i;int components=n;for(auto&e:edges){int a=find(e[0]),b=find(e[1]);if(a!=b){if(sz[a]<sz[b])swap(a,b);p[b]=a;sz[a]+=sz[b];--components;}}return components;}
};
```
