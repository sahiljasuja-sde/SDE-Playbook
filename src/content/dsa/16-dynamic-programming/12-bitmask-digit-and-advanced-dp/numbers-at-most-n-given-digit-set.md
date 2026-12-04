---
title: Numbers At Most N Given Digit Set
order: 1103
difficulty: Hard
leetcode: https://leetcode.com/problems/numbers-at-most-n-given-digit-set/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, digit-dp, memoization]
subsection: "Dynamic Programming - Bitmask, Digit, and Advanced DP"
---

# LeetCode 902 — Numbers At Most N Given Digit Set

**LeetCode:** [Numbers At Most N Given Digit Set](https://leetcode.com/problems/numbers-at-most-n-given-digit-set/)

## Problem

Given an array of `digits` which is sorted in **non-decreasing** order. You can write numbers using each `digits[i]` as many times as we want. Return *the number of positive integers that can be generated that are less than or equal to a given integer `n`*.

**Example:**
```text
Input:  digits = {"1", "3", "5", "7"}, n = 100
Output: 20
Explanation: 4 one-digit numbers + 16 two-digit numbers = 20 numbers <= 100.
```

---

## Optimal Approach: Tight-Bound & Leading-Zero Digit DP ($O(\log_{10} N \cdot D)$)

### 1. Core Intuition

Convert `n` into its decimal string `upper` of length `L` and build valid numbers from most-significant digit `pos = 0` down to `L - 1` using the standard **Digit DP `(pos, tight, started)` template**:
- **`pos`:** Current decimal position (`0 .. L - 1`).
- **`tight` (`bool`):** `true` iff all placed digits so far match the prefix of `upper` (constraining the next digit to `<= upper[pos]`); `false` once an earlier digit was strictly smaller (allowing any digit in `digits`).
- **`started` (`bool`):** `true` once at least one non-zero digit has been placed. While `!started`, we may choose to **skip placing a digit** at `pos` (`dfs(pos + 1, false, false)`) to generate shorter numbers with fewer than `L` digits!

### 2. Optimal C++ Solution

```cpp
#include <cstring>
#include <string>
#include <vector>
using namespace std;

class Solution {
    string upper;
    vector<char> allowed;
    int memo[12][2][2];

    int dfs(int pos, bool tight, bool started) {
        if (pos == static_cast<int>(upper.size())) {
            return started ? 1 : 0; // Exclude the all-empty/zero number
        }
        if (memo[pos][tight][started] != -1) {
            return memo[pos][tight][started];
        }

        int ways = 0;

        // Option 1: Stay in leading-zero state (produces numbers with fewer digits than upper)
        if (!started) {
            ways += dfs(pos + 1, false, false);
        }

        // Option 2: Place an allowed digit at position `pos`
        for (char d : allowed) {
            if (tight && d > upper[pos]) {
                break; // `allowed` is sorted ascending
            }
            bool nextTight = tight && (d == upper[pos]);
            ways += dfs(pos + 1, nextTight, true);
        }

        return memo[pos][tight][started] = ways;
    }

public:
    int atMostNGivenDigitSet(vector<string>& digits, int n) {
        upper = to_string(n);
        allowed.clear();
        allowed.reserve(digits.size());
        for (const string& s : digits) {
            allowed.push_back(s[0]);
        }

        memset(memo, -1, sizeof(memo));
        return dfs(0, true, false);
    }
};
```

### 3. Detailed Dry Run

**Input:** `digits = {"1", "3", "5", "7"}`, `n = 100` (`upper = "100"`, `L = 3`)

- `dfs(0, tight = true, started = false)`:
  - Skip `pos = 0` (`!started`) $\rightarrow$ `dfs(1, false, false)`:
    - Skip `pos = 1` $\rightarrow$ `dfs(2, false, false)` places any of `4` digits at `pos = 2` $\rightarrow$ **`4`** one-digit numbers.
    - Place any of `4` digits at `pos = 1` $\rightarrow$ `4 * 4` = **`16`** two-digit numbers.
  - Place digit at `pos = 0` (`tight = true`):
    - `d = '1' == upper[0]` $\rightarrow$ `dfs(1, tight = true, started = true)`: every `d >= '1' > upper[1] ('0')` breaks $\rightarrow$ **`0`** three-digit numbers.
    - `d = '3' > '1'` $\rightarrow$ breaks.
- Total = `4 + 16 + 0 = 20`.

**Final Output:** `20`

### 4. Why This Works

Tracking `started` cleanly handles numbers of lengths `1, 2, ..., L - 1` inside a single unified recursion without needing a separate power-sum loop for shorter lengths.

### 5. Important Edge Cases & Follow-Ups

- **`n` is smaller than every digit in `digits` (`digits = {"5"}, n = 3`):** `dfs(0, true, false)` skips `pos = 0` (`started = false`) and returns `0`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(\log_{10} N \cdot D)$ | Evaluates at most $4 \cdot \log_{10} N$ states, each iterating over $D \le 9$ digits. |
| **Space** | $O(\log_{10} N)$ | Fixed `12 x 2 x 2` memoization table and recursion stack depth $\log_{10} N$. |

> **Interview Pattern:** Foundational Digit DP (`dfs(pos, tight, started)`). Always include `started` whenever leading zeros must be ignored or shorter-length numbers must be counted.
