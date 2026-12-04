---
title: Largest Rectangle in Histogram
order: 4
subsection: Stack and Monotonic Stack
tags: [dsa, cpp]
---

# Largest Rectangle in Histogram

## Problem statement

Return the area of the largest rectangle in a histogram of bar heights.

## Constraints

n <= 10^5; heights and area fit the required integer type.

## Intuition

Use indices of increasing bars. When a shorter bar ends a run, pop and calculate the maximal rectangle with that bar as minimum height.

## Concrete dry run

`[2,1,5,6,2,3]`: pop 6 with width 1 gives 6, pop 5 gives 10, then final 2 at indices creates 4; maximum 10.

## Edge cases

All equal bars yield n times height; zeros split runs; n=0 area 0.

## Proof / invariant sketch

A popped bar has a first smaller index to the left and the current bar to the right, so the width is maximal for that height.

## Complexity

Time O(n); extra space O(n).

## Optimal C++17/20 solution

```cpp
#include <stack>
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
public:
    int largestRectangleArea(vector<int>& heights) {
        heights.push_back(0);
        stack<int> st;
        long long best=0;
        for (int i=0;i<(int)heights.size();++i) {
            while (!st.empty() && heights[i] < heights[st.top()]) {
                int h=heights[st.top()]; st.pop();
                int left=st.empty()?0:st.top()+1;
                best=max(best,(long long)h*(i-left));
            }
            st.push(i);
        }
        heights.pop_back();
        return (int)best;
    }
};
```
