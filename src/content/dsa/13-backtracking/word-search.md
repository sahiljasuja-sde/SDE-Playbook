---
title: Word Search
order: 13
subsection: Backtracking
tags: [dsa, cpp]
---

# Word Search

## Problem statement

Return whether a board contains a word formed by adjacent horizontally or vertically neighboring letters without reusing cells.

## Constraints

board <= 6×7 in standard constraints; word length <= 15.

## Intuition

DFS from every matching start, mark the visited cell temporarily, and restore it after recursion.

## Concrete dry run

For board `A B C E / S F C S / A D E E`, word `ABCCED`: DFS follows A-B-C-C-E-D.

## Edge cases

Empty word, 1×1 board, duplicate letters, no solution.

## Proof / invariant sketch

Any valid path is a prefix walk; the DFS enumerates every adjacent prefix path and marks exactly the current path.

## Complexity

Time O(RC·3^L); extra O(L) recursion.

## Optimal C++17/20 solution

```cpp
#include <vector>
#include <string>
using namespace std;

class Solution{
 bool dfs(vector<vector<char>>& b,int r,int c,string& w,int i){if(i==(int)w.size())return true;if(r<0||c<0||r>=b.size()||c>=b[0].size()||b[r][c]!=w[i])return false;char x=b[r][c];b[r][c]='\0';bool ok=dfs(b,r+1,c,w,i+1)||dfs(b,r-1,c,w,i+1)||dfs(b,r,c+1,w,i+1)||dfs(b,r,c-1,w,i+1);b[r][c]=x;return ok;}
public:
 bool exist(vector<vector<char>>& board,string word){for(int r=0;r<(int)board.size();++r)for(int c=0;c<(int)board[0].size();++c)if(dfs(board,r,c,word,0))return true;return false;}
};
```
