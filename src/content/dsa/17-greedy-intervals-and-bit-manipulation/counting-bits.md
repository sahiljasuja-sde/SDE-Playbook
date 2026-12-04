---
title: Counting Bits
order: 17
subsection: Greedy, Intervals, and Bit Manipulation
tags: [dsa, cpp]
---

# Counting Bits

## Problem statement

For each 0 <= i <= n, return the number of set bits in i.

## Constraints

n <= 10^5.

## Intuition

If `dp[i]=dp[i>>1]+(i&1)`, one shifted right value and the least significant bit form the count.

## Concrete dry run

n=5: 0,1,1,2,1,2.

## Edge cases

n=0, powers of two, large n; avoid integer overflow by no shifted out-of-range index.

## Proof / invariant sketch

Removing the least significant bit changes i to i>>1; that bit contributes i&1.

## Complexity

Time O(n); extra O(n) for answer.

## Optimal C++17/20 solution

```cpp
#include <vector>
using namespace std;

class Solution{
public:
 vector<int> countBits(int n){vector<int> dp(n+1);for(int i=1;i<=n;++i)dp[i]=dp[i>>1]+(i&1);return dp;}
};
```
