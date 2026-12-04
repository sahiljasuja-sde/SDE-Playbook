---
title: Evaluate Reverse Polish Notation
order: 37
subsection: "Stack, Queue & Monotonic"
difficulty: Medium
leetcode: https://leetcode.com/problems/evaluate-reverse-polish-notation/
tags: [dsa, cpp, faang-160, stack, math]
---

# LeetCode 150 — Evaluate Reverse Polish Notation

**LeetCode:** [Evaluate Reverse Polish Notation](https://leetcode.com/problems/evaluate-reverse-polish-notation/)

## Problem

You are given an array of strings `tokens` that represents an arithmetic expression in **Reverse Polish Notation** (postfix). Evaluate the expression and return an integer representing its value. Valid operators are `+`, `-`, `*`, and `/`, and division between two integers always **truncates toward zero**.

**Example:**
```text
Input:  tokens = {"2", "1", "+", "3", "*"}
Output: 9
Explanation: ((2 + 1) * 3) = 9.
```

---

## Optimal Approach: Postfix Operand Evaluation Stack

### 1. Core Intuition

In Reverse Polish Notation, every operator immediately follows its two operands, eliminating parentheses and precedence rules:
1. Iterate through `tokens`:
   - If the token is an operator (`"+"`, `"-"`, `"*"`, `"/"`), pop the **right** operand `b` first, then the **left** operand `a`.
   - Compute `a op b` (preserving operand order `a - b` and `a / b`!) and push the result back onto the stack.
   - Otherwise parse the integer with `stoll(tok)` and push it.
2. Return `static_cast<int>(st.top())`.

### 2. Optimal C++ Solution

```cpp
#include <stack>
#include <string>
#include <vector>
using namespace std;

class Solution {
public:
    int evalRPN(vector<string>& tokens) {
        stack<long long> st;

        for (const string& tok : tokens) {
            if (tok == "+" || tok == "-" || tok == "*" || tok == "/") {
                long long b = st.top();
                st.pop();
                long long a = st.top();
                st.pop();

                if (tok == "+") st.push(a + b);
                else if (tok == "-") st.push(a - b);
                else if (tok == "*") st.push(a * b);
                else st.push(a / b);
            } else {
                st.push(stoll(tok));
            }
        }

        return static_cast<int>(st.top());
    }
};
```

### 3. Detailed Dry Run

**Input:** `tokens = {"4", "13", "5", "/", "+"}`

- `"4"` $\rightarrow$ `st = [4]`
- `"13"` $\rightarrow$ `st = [4, 13]`
- `"5"` $\rightarrow$ `st = [4, 13, 5]`
- `"/"` $\rightarrow$ pops `b = 5`, `a = 13`, pushes `13 / 5 = 2` $\rightarrow$ `st = [4, 2]`
- `"+"` $\rightarrow$ pops `b = 2`, `a = 4`, pushes `4 + 2 = 6` $\rightarrow$ `st = [6]`

**Final Output:** `6`

### 4. Why This Works

Using `long long` for intermediate stack values protects against transient intermediate overflows before final truncation, and C++ integer division `/` natively truncates toward zero as required.

### 5. Important Edge Cases & Follow-Ups

- **Negative numbers (`"-11"`):** Checking `tok == "-"` (exact single-character match) avoids misclassifying negative literals like `"-11"` as subtraction operators.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Each of the $n$ tokens is pushed or popped in $O(1)$ time. |
| **Space** | $O(n)$ | Operand stack holds up to $(n + 1) / 2$ numbers. |

> **Interview Pattern:** Postfix Operand Stack (`b = pop(), a = pop(), push(a op b)`). Always pop the **second** operand `b` before the **first** operand `a` for non-commutative `-` and `/`.
