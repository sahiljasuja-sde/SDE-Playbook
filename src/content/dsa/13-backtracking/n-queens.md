---
title: N-Queens
order: 13
subsection: Backtracking
tags: [dsa, cpp]
---

# N-Queens

## Problem statement

Place n queens on an n×n board so no two share a row, column, or diagonal.

## Constraints

n <= 9 typically.

## Intuition

Place one queen per row and track occupied columns and both diagonals using sets or bit masks.

## Concrete dry run

n=4: placements include `".Q..", "...Q", "Q...", "..Q."`.

## Edge cases

n=1, n=2/3 no solution, n=4; exact board strings.

## Proof / invariant sketch

At every row the constraints remove conflicting columns, and a complete placement has exactly n mutually safe queens.

## Complexity

Time O(n!) worst-case; extra O(n).

## Optimal C++17/20 solution

```cpp
#include <vector>
#include <string>
using namespace std;

class Solution{
 vector<vector<string>> ans;vector<string> board;
 void dfs(int r,int n,unsigned col,unsigned d1,unsigned d2){if(r==n){ans.push_back(board);return;}for(int c=0;c<n;++c){unsigned cm=1u<<c,dm1=1u<<(r-c+n-1),dm2=1u<<(r+c);if(col&cm||d1&dm1||d2&dm2)continue;board[r][c]='Q';dfs(r+1,n,col|cm,d1|dm1,d2|dm2);board[r][c]='.';}} 
public:
 vector<vector<string>> solveNQueens(int n){board=vector<string>(n,string(n,'.'));dfs(0,n,0,0,0);return ans;}
};
```
