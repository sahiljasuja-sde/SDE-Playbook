---
title: Valid Parentheses
order: 4
subsection: Stack and Monotonic Stack
tags: [dsa, cpp]
---

# Valid Parentheses

## Problem statement

Determine whether a string containing brackets is properly paired and ordered.

## Constraints

n <= 10^4; characters outside `()[]{} ` are normally not allowed.

## Intuition

Push open brackets and pop only when the next character matches the corresponding top.

## Concrete dry run

`({[]})`: push `(`, `{`, `[`, then close and pop `]`, `}`, `(`; end empty.

## Edge cases

An unmatched closing bracket, extra opener, empty string, or mixed order `[)]` are invalid.

## Proof / invariant sketch

The top of a stack is the oldest currently open nesting frame. A close can be valid only if it matches that exact frame.

## Complexity

Time O(n); extra space O(n).

## Optimal C++17/20 solution

```cpp
#include <stack>
#include <string>
using namespace std;

class Solution {
public:
    bool isValid(string s) {
        stack<char> st;
        for (char c : s) {
            if (c=='(' || c=='[' || c=='{') st.push(c);
            else {
                if (st.empty()) return false;
                char top=st.top(); st.pop();
                if (c==')' && top!='(') return false;
                if (c==']' && top!='[') return false;
                if (c=='}' && top!='{') return false;
            }
        }
        return st.empty();
    }
};
```
