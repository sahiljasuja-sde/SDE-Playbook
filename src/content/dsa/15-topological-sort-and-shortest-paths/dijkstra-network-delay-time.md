---
title: Dijkstra: Network Delay Time
order: 15
subsection: Topological Sort and Shortest Paths
tags: [dsa, cpp]
---

# Dijkstra: Network Delay Time

## Problem statement

Find the time when all nodes receive a signal from source `k`, or -1 if some are unreachable.

## Constraints

n <= 100, positive edge weights <= 600.

## Intuition

Run Dijkstra with a min-heap of `(distance,node)`, skip stale entries, and maximize settled distances.

## Concrete dry run

From 1 to 2 weight 1 and 3 weight 2, node 4 via 2 at 2: Dijkstra settles 2 then 3 then 4.

## Edge cases

No edges, source unreachable, zero/positive weights; negative weights make Dijkstra invalid.

## Proof / invariant sketch

Positive-edge relaxation in settled distances is the shortest-path distance; max distance is the first time all nodes receive signal.

## Complexity

Time O((n+e)log n); extra O(n+e).

## Optimal C++17/20 solution

```cpp
#include <vector>
#include <queue>
#include <climits>
using namespace std;

class Solution{
public:
 int networkDelayTime(vector<vector<int>>& times,int n,int k){vector<vector<pair<int,int>>>g(n+1);for(auto&e:times)g[e[0]].push_back({e[1],e[2]});vector<int>d(n+1,INT_MAX);d[k]=0;priority_queue<pair<int,int>,vector<pair<int,int>>,greater<pair<int,int>>>q;q.push({0,k});while(!q.empty()){auto [du,u]=q.top();q.pop();if(du!=d[u])continue;for(auto [v,w]:g[u])if(du+w<d[v]){d[v]=du+w;q.push({d[v],v});}}int ans=0;for(int i=1;i<=n;++i){if(d[i]==INT_MAX)return -1;ans=max(ans,d[i]);}return ans;}
};
```
