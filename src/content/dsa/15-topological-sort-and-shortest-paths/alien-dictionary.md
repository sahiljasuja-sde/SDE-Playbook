---
title: Alien Dictionary
order: 15
subsection: Topological Sort and Shortest Paths
tags: [dsa, cpp]
---

# Alien Dictionary

## Problem statement

Derive an unknown alphabet order from sorted alien words, or return empty if invalid.

## Constraints

At least one word; total length <= 10^4.

## Intuition

Compare adjacent words and add the first differing character edge. Detect prefix-invalid cases and topologically sort.

## Concrete dry run

`["wrt","wrf","er","ett","rftt"]`: wrt<wrf gives t<f, wrt and wrf give r<e; topological order can be `wertf`.

## Edge cases

Prefix `abc` before `ab` invalid, cycle, missing letters, no unique order.

## Proof / invariant sketch

The sort constraints are exactly adjacent differing first characters plus the prefix rule; Kahn finds a valid order or cycle.

## Complexity

Time O(total chars + alphabet edges); extra O(V+E).

## Optimal C++17/20 solution

```cpp
#include <string>
#include <vector>
#include <unordered_set>
#include <unordered_map>
#include <queue>
using namespace std;

class Solution{
public:
 string alienOrder(vector<string>& words){unordered_map<char,unordered_set<char>>g;unordered_map<char,int>indeg;for(auto&w:words)for(char c:w)indeg[c]=0;for(int i=0;i+1<(int)words.size();++i){string&a=words[i],&b=words[i+1];if(a.size()>b.size()&&a.compare(0,b.size(),b)==0)return "";int z=min(a.size(),b.size());for(int j=0;j<z;++j)if(a[j]!=b[j]){if(g[a[j]].insert(b[j]).second)++indeg[b[j]];break;}}queue<char>q;for(auto&[c,v]:indeg)if(v==0)q.push(c);string ans;while(!q.empty()){char c=q.front();q.pop();ans+=c;for(char d:g[c])if(--indeg[d]==0)q.push(d);}return ans.size()==indeg.size()?ans:"";}
};
```
