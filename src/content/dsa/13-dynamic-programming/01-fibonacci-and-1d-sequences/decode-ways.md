---
title: Decode Ways
order: 1006
difficulty: Medium
leetcode: https://leetcode.com/problems/decode-ways/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, string]
subsection: "Dynamic Programming - Fibonacci and 1D Sequences"
---

# LeetCode 91 — Decode Ways

**LeetCode:** [Decode Ways](https://leetcode.com/problems/decode-ways/)

## Problem

A message containing letters from `A-Z` can be **encoded** into numbers using `'A' -> "1"`, `'B' -> "2"`, ..., `'Z' -> "26"`. Given a string `s` containing only digits, return the **number of ways** to **decode** it.

**Example:**
```text
Input:  s = "226"
Output: 3
Explanation: "226" can be decoded as "BZ" (2 26), "VF" (22 6), or "BBF" (2 2 6).
```

---

## Optimal Approach: Conditional 1-Digit & 2-Digit Fibonacci Transition ($O(1)$ Space)

### 1. Core Intuition

At index `i` (`1 <= i < n`), `dp[i + 1]` (ways to decode prefix `s[0 .. i]`) sums up to two valid backward transitions:
1. **Single-digit match (`s[i] != '0'`):** `'0'` cannot stand alone, so if `s[i]` is `'1'..'9'`, add `prev1` (`dp[i]`).
2. **Two-digit match (`10 <= stoi(s[i-1..i]) <= 26`):** Valid two-digit codes have no leading zero (`>= 10`) and do not exceed `'Z'` (`<= 26`), so add `prev2` (`dp[i - 1]`).

If neither condition holds (e.g., `"00"` or `"30"`), `curr` naturally becomes `0` and propagates `0` to the end.

### 2. Optimal C++ Solution

```cpp
#include <string>
using namespace std;

class Solution {
public:
    int numDecodings(string s) {
        if (s.empty() || s[0] == '0') {
            return 0;
        }

        int n = static_cast<int>(s.size());
        int prev2 = 1; // dp[0]: empty prefix has 1 valid decoding
        int prev1 = 1; // dp[1]: s[0] != '0' has 1 valid decoding

        for (int i = 1; i < n; ++i) {
            int curr = 0;

            if (s[i] != '0') {
                curr += prev1;
            }

            int twoDigit = (s[i - 1] - '0') * 10 + (s[i] - '0');
            if (twoDigit >= 10 && twoDigit <= 26) {
                curr += prev2;
            }

            prev2 = prev1;
            prev1 = curr;
        }

        return prev1;
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "226"`

- Init: `s[0] = '2' != '0'` $\rightarrow$ `prev2 = 1, prev1 = 1`.
- `i = 1 ('2')`:
  - `s[1] != '0'` $\rightarrow$ `curr += 1`.
  - `twoDigit = 22` (`10..26`) $\rightarrow$ `curr += 1` (`curr = 2`).
  - `prev2 = 1, prev1 = 2`.
- `i = 2 ('6')`:
  - `s[2] != '0'` $\rightarrow$ `curr += 2`.
  - `twoDigit = 26` (`10..26`) $\rightarrow$ `curr += 1` (`curr = 3`).
  - `prev2 = 2, prev1 = 3`.

**Final Output:** `3`

### 4. Why This Works

Checking `twoDigit >= 10 && twoDigit <= 26` simultaneously enforces non-zero leading digits (rejecting `"01".."09"`) and alphabet upper bounds (rejecting `"27".."99"`).

### 5. Important Edge Cases & Follow-Ups

- **Leading zero (`s = "06"`):** Caught immediately by `s[0] == '0'`, returning `0`.
- **Unrecoverable zero (`s = "100"` or `"230"`):** `curr` evaluates to `0` at the invalid `'0'` and stays `0` through the end.
- **Follow-up — Decode Ways II (LC 639, with wildcard `'*'`):** Multiply `prev1` by `9` (for `'*'`) and `prev2` by `15`, `9`, or `6` depending on two-character wildcard combinations.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass over string `s` using integer arithmetic without substring allocations. |
| **Space** | $O(1)$ | Tracks only two rolling counters (`prev2`, `prev1`). |

> **Interview Pattern:** Guarded Multi-Step Fibonacci (`if (valid1) curr += prev1; if (valid2) curr += prev2;`).
