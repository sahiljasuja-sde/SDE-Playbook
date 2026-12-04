---
title: Valid Parenthesis String
order: 130
subsection: "Greedy"
difficulty: Medium
leetcode: https://leetcode.com/problems/valid-parenthesis-string/
tags: [dsa, cpp, faang-160, greedy, string, stack]
---

# LeetCode 678 — Valid Parenthesis String

**LeetCode:** [Valid Parenthesis String](https://leetcode.com/problems/valid-parenthesis-string/)

## Problem

Given a string `s` containing only three types of characters: `'('`, `')'`, and `'*'`, return `true` if `s` is **valid**. Any `'*'` can be treated as a single right parenthesis `')'`, a single left parenthesis `'('`, or an empty string `""`.

**Example:**
```text
Input:  s = "(*))"
Output: true
Explanation: Treating '*' as '(' yields "(())", which is balanced.
```

---

## Optimal Approach: Open-Parenthesis Balance Interval `[low, high]` Greedy ($O(1)$ Space)

### 1. Core Intuition

Instead of branching exponentially on every `'*'`, track the **contiguous range `[low, high]`** of possible unmatched open `'('` counts after reading prefix `s[0..i]`:
- `low`: minimum possible unmatched `'('` count (treating `'*'` greedily as `')'` or `""`).
- `high`: maximum possible unmatched `'('` count (treating `'*'` greedily as `'('`).

Update `[low, high]` for each character `c` in `s`:
1. `c == '('`: `++low; ++high;`
2. `c == ')'`: `--low; --high;`
3. `c == '*'`: `--low; ++high;`
4. **Upper-bound check:** If `high < 0`, even converting *every* `'*'` to `'('` still leaves an unmatched `')'` $\rightarrow$ return `false` immediately!
5. **Lower-bound clamp:** If `low < 0`, clamp `low = 0` (since a `'*'` that would have dropped `low` below `0` simply acts as empty string `""` instead of an illegal closing `')'`).
6. At the end of `s`, return `low == 0` (meaning `0` unmatched `'('` lies inside `[low, high]`).

### 2. Optimal C++ Solution

```cpp
#include <string>
using namespace std;

class Solution {
public:
    bool checkValidString(string s) {
        int low = 0;
        int high = 0;

        for (char c : s) {
            if (c == '(') {
                ++low;
                ++high;
            } else if (c == ')') {
                --low;
                --high;
            } else { // c == '*'
                --low;
                ++high;
            }

            if (high < 0) {
                return false;
            }
            if (low < 0) {
                low = 0;
            }
        }

        return low == 0;
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "(*))"`

- `'('`: `low = 1, high = 1`.
- `'*'`: `low = 0, high = 2`.
- `')'`: `low = -1` $\rightarrow$ clamped to `0`; `high = 1`.
- `')'`: `low = -1` $\rightarrow$ clamped to `0`; `high = 0`.
- End of string: `low == 0` $\rightarrow$ returns `true`!

**Final Output:** `true`

### 4. Why This Works

Because each wildcard shifts the open-bracket balance by `-1`, `0`, or `+1`, the set of achievable valid balances at every prefix is always a contiguous integer interval `[low, high]` with `low >= 0`.

### 5. Important Edge Cases & Follow-Ups

- **Trailing unmatched `'('` before `'*'` (`s = "*("`):**
  - `'*'` $\rightarrow$ `low = 0 (clamped), high = 1`.
  - `'('` $\rightarrow$ `low = 1, high = 2`.
  - End: `low == 1 != 0` $\rightarrow$ returns `false`!
- **Follow-up — Locked Parentheses String (LC 2116):** Identical `[low, high]` balance tracking where `locked[i] == '0'` plays the exact role of `'*'`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass over `s`. |
| **Space** | $O(1)$ | Tracks only two integer bounds (`low` and `high`). |

> **Interview Pattern:** Wildcard Balance Range `[low, high]` (`if (high < 0) return false; low = max(0, low);`). Collapses $3^k$ wildcard branching into $O(n)$ time and $O(1)$ space.
