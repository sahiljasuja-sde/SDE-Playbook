---
title: Daily Temperatures
order: 4
subsection: Stack and Monotonic Stack
tags: [dsa, cpp]
---

# Daily Temperatures

## Problem statement

For each day, return the number of days to wait until a warmer temperature.

## Constraints

n <= 10^5; temperature range is platform-independent.

## Intuition

Maintain indices of temperatures that have no warmer future value yet. When a warmer day arrives, resolve them.

## Concrete dry run

`[73,74,75,71,69,72,76]`: 73 waits 1, 74 waits 1, 75 waits 4, 71 waits 1, 69 waits 1, 72 waits 1, 76 waits 0.

## Edge cases

Strictly warmer means equal temperatures do not resolve a wait; decreasing tails remain 0.

## Proof / invariant sketch

Each index is pushed and popped at most once, and a popped index is resolved to the first strictly greater temperature encountered.

## Complexity

Time O(n); extra space O(n).

## Optimal C++17/20 solution

```cpp
#include <stack>
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> dailyTemperatures(vector<int>& temperatures) {
        vector<int> answer(temperatures.size(), 0);
        stack<int> st;
        for (int i=0;i<(int)temperatures.size();++i) {
            while (!st.empty() && temperatures[i] > temperatures[st.top()]) {
                int j=st.top(); st.pop(); answer[j]=i-j;
            }
            st.push(i);
        }
        return answer;
    }
};
```
