---
title: Decode String
order: 43
subsection: "Stack, Queue & Monotonic"
difficulty: Medium
leetcode: https://leetcode.com/problems/decode-string/
tags: [dsa, cpp, faang-160, stack, string, recursion]
---

# LeetCode 394 — Decode String

**LeetCode:** [Decode String](https://leetcode.com/problems/decode-string/)

## Problem

Given an encoded string, return its decoded string. The encoding rule is `k[encoded_string]`, where the `encoded_string` inside the square brackets is repeated exactly `k` times (`k` is a positive integer, and brackets may be arbitrarily nested).

**Example:**
```text
Input:  s = "3[a2[c]]"
Output: "accaccacc"
Explanation: Inner "2[c]" expands to "cc", forming "3[acc]", which expands to "accaccacc".
```

---

## Optimal Approach: Dual-Stack Scope Snapshot (`countStack` + `stringStack`)

### 1. Core Intuition

Every `'['` opens a new nested scope, saving the parent prefix string and repeat multiplier until the matching `']'` closes it:
1. Maintain `stack<int> countSt`, `stack<string> strSt`, `int currNum = 0`, and `string currStr`.
2. Scan each character `ch` in `s`:
   - **Digit (`'0'..'9'`):** Accumulate multi-digit multiplier `currNum = currNum * 10 + (ch - '0')`.
   - **`'['`:** Push `currNum` onto `countSt` and `std::move(currStr)` onto `strSt`, then reset `currNum = 0` and `currStr.clear()`.
   - **`']'`:** Pop `int repeat = countSt.top()` and `string prevStr = std::move(strSt.top())`; append `currStr` `repeat` times onto `prevStr` and set `currStr = std::move(prevStr)`.
   - **Letter:** Append `currStr.push_back(ch)`.

### 2. Optimal C++ Solution

```cpp
#include <cctype>
#include <stack>
#include <string>
#include <utility>
using namespace std;

class Solution {
public:
    string decodeString(string s) {
        stack<int> countSt;
        stack<string> strSt;
        int currNum = 0;
        string currStr;

        for (char ch : s) {
            if (isdigit(static_cast<unsigned char>(ch))) {
                currNum = currNum * 10 + (ch - '0');
            } else if (ch == '[') {
                countSt.push(currNum);
                strSt.push(std::move(currStr));
                currNum = 0;
                currStr.clear();
            } else if (ch == ']') {
                int repeat = countSt.top();
                countSt.pop();
                string expanded = std::move(strSt.top());
                strSt.pop();

                expanded.reserve(expanded.size() + currStr.size() * repeat);
                for (int i = 0; i < repeat; ++i) {
                    expanded += currStr;
                }
                currStr = std::move(expanded);
            } else {
                currStr.push_back(ch);
            }
        }

        return currStr;
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "3[a2[c]]"`

- `'3'` $\rightarrow$ `currNum = 3`
- `'['` $\rightarrow$ `countSt = [3]`, `strSt = [""]`, `currNum = 0`, `currStr = ""`
- `'a'` $\rightarrow$ `currStr = "a"`
- `'2'` $\rightarrow$ `currNum = 2`
- `'['` $\rightarrow$ `countSt = [3, 2]`, `strSt = ["", "a"]`, `currNum = 0`, `currStr = ""`
- `'c'` $\rightarrow$ `currStr = "c"`
- `']'` $\rightarrow$ pops `repeat = 2`, `prev = "a"` $\rightarrow$ `currStr = "a" + "cc" = "acc"`
- `']'` $\rightarrow$ pops `repeat = 3`, `prev = ""` $\rightarrow$ `currStr = "" + "accaccacc" = "accaccacc"`.

**Final Output:** `"accaccacc"`

### 4. Why This Works

Pre-allocating `expanded.reserve(...)` and moving strings with `std::move` avoids quadratic reallocation overhead when expanding deeply nested or high-repeat segments.

### 5. Important Edge Cases & Follow-Ups

- **Multi-digit multipliers (`"100[leetcode]"`):** `currNum = currNum * 10 + (ch - '0')` handles arbitrary multi-digit repeat counts.
- **Follow-up — Recursive index-pointer DFS:** Passing a reference `int& idx` through recursion uses the call stack instead of explicit stacks.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(N + \text{outputSize})$ | Scans the input once and writes each character of the expanded output once. |
| **Space** | $O(N + \text{outputSize})$ | Stacks store active scope frames proportional to bracket depth and decoded substring sizes. |

> **Interview Pattern:** Dual-Stack Scope Restoration (`'['` pushes state, `']'` pops and merges). Standard iterative replacement for recursive descent parsing.
