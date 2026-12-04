---
title: Basic Calculator II
order: 44
subsection: "Stack, Queue & Monotonic"
difficulty: Medium
leetcode: https://leetcode.com/problems/basic-calculator-ii/
tags: [dsa, cpp, faang-160, stack, string, math]
---

# LeetCode 227 — Basic Calculator II

**LeetCode:** [Basic Calculator II](https://leetcode.com/problems/basic-calculator-ii/)

## Problem

Given a string `s` which represents a valid arithmetic expression containing non-negative integers, `'+'`, `'-'`, `'*'`, `'/'`, and empty spaces `' '`, evaluate the expression and return its value. Integer division should **truncate toward zero**.

**Example:**
```text
Input:  s = "3+2*2"
Output: 7
Explanation: High-precedence '*' binds immediately (2 * 2 = 4), then deferred '+' sums 3 + 4 = 7.
```

---

## Optimal Approach: Operator-Precedence Stack (Deferred Addition/Subtraction)

### 1. Core Intuition

Without parentheses, arithmetic has only two precedence tiers:
- **High precedence (`*`, `/`):** Must bind immediately to the preceding term on top of the stack (`st.top() *= currNum` or `st.top() /= currNum`).
- **Low precedence (`+`, `-`):** Defer addition by pushing `+currNum` or `-currNum` onto the stack, then sum the entire stack at the end!

Track `char prevOp = '+'` and commit the pending operation whenever encountering a new operator or reaching the end of the string (`i == n - 1`).

### 2. Optimal C++ Solution

```cpp
#include <cctype>
#include <stack>
#include <string>
using namespace std;

class Solution {
public:
    int calculate(string s) {
        int n = static_cast<int>(s.size());
        stack<int> st;
        long long currNum = 0;
        char prevOp = '+';

        for (int i = 0; i < n; ++i) {
            char ch = s[i];
            if (isdigit(static_cast<unsigned char>(ch))) {
                currNum = currNum * 10 + (ch - '0');
            }

            if ((!isdigit(static_cast<unsigned char>(ch)) && ch != ' ') || i == n - 1) {
                if (prevOp == '+') {
                    st.push(static_cast<int>(currNum));
                } else if (prevOp == '-') {
                    st.push(static_cast<int>(-currNum));
                } else if (prevOp == '*') {
                    st.top() = static_cast<int>(st.top() * currNum);
                } else if (prevOp == '/') {
                    st.top() = static_cast<int>(st.top() / currNum);
                }
                prevOp = ch;
                currNum = 0;
            }
        }

        int total = 0;
        while (!st.empty()) {
            total += st.top();
            st.pop();
        }
        return total;
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = " 3 + 5 / 2 "`

- `'3'`: `currNum = 3`.
- `'+'` (`prevOp = '+'`): pushes `3` (`st = [3]`), sets `prevOp = '+'`, `currNum = 0`.
- `'5'`: `currNum = 5`.
- `'/'` (`prevOp = '+'`): pushes `5` (`st = [3, 5]`), sets `prevOp = '/'`, `currNum = 0`.
- `'2'`: `currNum = 2`.
- Trailing `' '` at `i == n - 1` (`prevOp = '/'`): updates `st.top() = 5 / 2 = 2` (`st = [3, 2]`).
- Sum stack: `3 + 2 = 5`.

**Final Output:** `5`

### 4. Why This Works

Triggering evaluation on `i == n - 1` even if `s.back()` is a space `' '` guarantees the final operand is always flushed using the last active `prevOp`.

### 5. Important Edge Cases & Follow-Ups

- **Trailing whitespace (`"42   "`):** Checking `|| i == n - 1` in the outer `if` (while excluding `' '` from resetting `prevOp` only if non-last) still applies `prevOp` cleanly because `prevOp` is evaluated *before* `prevOp = ch` is updated.
- **Follow-up — $O(1)$ space optimization:** Because we only ever inspect `st.top()`, replace the entire stack with two integers `result` and `lastTerm` (`result += lastTerm` before setting `lastTerm = +currNum` / `-currNum`, or `lastTerm *= currNum` / `lastTerm /= currNum`) in $O(1)$ space.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single pass over `s` plus a linear drain of at most $n / 2$ terms. |
| **Space** | $O(n)$ | Stack holds up to $(n + 1) / 2$ additive terms (reducible to $O(1)$ using `lastTerm`). |

> **Interview Pattern:** Two-Tier Precedence Stack (`+`/`-` push signed terms; `*`/`/` mutate `st.top()`). Mention the $O(1)$ `lastTerm` register optimization to stand out in interviews.
