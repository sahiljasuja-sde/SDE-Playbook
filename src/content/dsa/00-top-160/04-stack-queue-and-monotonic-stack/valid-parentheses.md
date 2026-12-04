---
title: Valid Parentheses
order: 35
subsection: "Stack, Queue & Monotonic"
difficulty: Easy
leetcode: https://leetcode.com/problems/valid-parentheses/
tags: [dsa, cpp, faang-160, stack, string]
---

# LeetCode 20 — Valid Parentheses

**LeetCode:** [Valid Parentheses](https://leetcode.com/problems/valid-parentheses/)

## Problem

Given a string `s` containing just the characters `'('`, `')'`, `'{'`, `'}'`, `'['` and `']'`, determine if the input string is valid. An input string is valid if open brackets are closed by the same type of brackets in the correct LIFO order, and every close bracket has a corresponding open bracket.

**Example:**
```text
Input:  s = "()[]{}"
Output: true
Explanation: Every opening bracket is closed by its matching counterpart in proper nested order.
```

---

## Optimal Approach: Expected-Closing-Bracket LIFO Stack

### 1. Core Intuition

Nested scopes obey Last-In, First-Out (LIFO) ordering—the most recently opened bracket must be the very next one closed:
1. If `s.size()` is odd, return `false` immediately.
2. When scanning an opening bracket (`'('`, `'['`, `'{'`), push its **expected closing counterpart** (`')'`, `']'`, `'}'`) onto the stack so matching becomes a single equality check.
3. When scanning a closing bracket, if `st.empty()` or `st.top() != ch`, return `false`; otherwise `st.pop()`.
4. After the scan completes, return `st.empty()` (ensuring no unclosed opening brackets remain).

### 2. Optimal C++ Solution

```cpp
#include <stack>
#include <string>
using namespace std;

class Solution {
public:
    bool isValid(string s) {
        if (s.size() % 2 == 1) return false;

        stack<char> st;
        for (char ch : s) {
            if (ch == '(') {
                st.push(')');
            } else if (ch == '[') {
                st.push(']');
            } else if (ch == '{') {
                st.push('}');
            } else {
                if (st.empty() || st.top() != ch) {
                    return false;
                }
                st.pop();
            }
        }

        return st.empty();
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "([{}])"`

- `'('` $\rightarrow$ `st = [')']`
- `'['` $\rightarrow$ `st = [')', ']']`
- `'{'` $\rightarrow$ `st = [')', ']', '}']`
- `'}'` $\rightarrow$ matches `st.top() == '}'` $\rightarrow$ `st = [')', ']']`
- `']'` $\rightarrow$ matches `st.top() == ']'` $\rightarrow$ `st = [')']`
- `')'` $\rightarrow$ matches `st.top() == ')'` $\rightarrow$ `st = []`
- `st.empty()` is `true` $\rightarrow$ returns `true`.

**Final Output:** `true`

### 4. Why This Works

Pushing the complementary closing delimiter eliminates a 3-way `switch` statement on every closing character while enforcing strict nested scope closure.

### 5. Important Edge Cases & Follow-Ups

- **Leading closing bracket (`s = "]"`):** `st.empty()` is `true` on the first character and returns `false` without undefined `st.top()` access.
- **Unclosed opening brackets (`s = "((("`):** Loop finishes with `st.size() == 3`, returning `false`.
- **Follow-up — Single bracket type (`'('` and `')'` only):** Replace the stack with an integer `balance` counter (`++balance` on `'('`, `--balance` on `')'`, fail if `balance < 0`) in $O(1)$ space.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass pushing and popping each character at most once. |
| **Space** | $O(n)$ | Stack holds up to $n / 2$ unmatched opening brackets in the worst case (e.g., `"((("`). |

> **Interview Pattern:** Expected-Complement LIFO Stack. Always guard `st.top()` with `st.empty()` and verify `st.empty()` at the end.
