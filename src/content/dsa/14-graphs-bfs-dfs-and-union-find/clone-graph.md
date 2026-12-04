---
title: Clone Graph
order: 14
subsection: Graphs: BFS, DFS, and Union Find
tags: [dsa, cpp]
---

# Clone Graph

## Problem statement

Create a deep copy of an undirected connected graph.

## Constraints

Maximum 100 nodes; node values are 1..n and unique.

## Intuition

Use an original-to-copy map and DFS/BFS; create the copy before traversing neighbors to handle cycles.

## Concrete dry run

Node 1 neighbors 2/4: copy 1, copy 2, then copy 4, and neighbor references point to existing copy nodes.

## Edge cases

No nodes, 2-node cycle, self-loop, isolated node.

## Proof / invariant sketch

The map is an injection that is extended once per original, so revisiting via an edge retrieves the same copy.

## Complexity

Time O(V+E); extra O(V).

## Optimal C++17/20 solution

```cpp
#include <vector>
#include <unordered_map>
using namespace std;
class Node{public:int val;vector<Node*> neighbors;Node(int v):val(v){}};

class Solution{
 unordered_map<Node*,Node*> mp;
public:
 Node* cloneGraph(Node* node){if(!node)return nullptr;if(mp.count(node))return mp[node];Node* copy=new Node(node->val);mp[node]=copy;for(Node* n:node->neighbors)copy->neighbors.push_back(cloneGraph(n));return copy;}
};
```
