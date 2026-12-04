---
title: Decode Ways
order: 108
subsection: "Dynamic Programming"
difficulty: Medium
leetcode: https://leetcode.com/problems/decode-ways/
tags: [dsa, cpp, faang-160, dynamic-programming, string]
---

# LeetCode 91 — Decode Ways

**LeetCode:** [Decode Ways](https://leetcode.com/problems/decode-ways/)

## Problem

A message containing letters from `A-Z` can be encoded into numbers using `'A' -> "1"`, `'B' -> "2"`, ..., `'Z' -> "26"`. Given a string `s` containing only digits, return the **number of ways** to decode it.

**Example:**
```text
Input:  s = "226"
Output: 3
Explanation: "226" can be decoded as "BZ" (2 26), "VF" (22 6), or "BBF" (2 2 6).
```

---

## Optimal Approach: Rolling Two-State Constrained Fibonacci DP ($O(1)$ Space)

### 1. Core Intuition

At index `i` (`1 <= i <= n`, representing the prefix of length `i`), the last decoded letter uses either **1 digit** (`s[i - 1]`) or **2 digits** (`s[i - 2 .. i - 1]`):
1. **Leading zero guard:** If `s.empty() || s[0] == '0'`, return `0` immediately (no letter maps to `"0"` or `"06"`).
2. Seed `prev2 = 1` (`dp[0]`, empty prefix) and `prev1 = 1` (`dp[1]`, since `s[0] != '0'`).
3. For `i` from `2` to `n`:
   - `int curr = 0;`
   - **Single-digit decode:** If `s[i - 1] != '0'`, `curr += prev1`.
   - **Two-digit decode:** Compute `int twoDigit = (s[i - 2] - '0') * 10 + (s[i - 1] - '0')`. If `10 <= twoDigit && twoDigit <= 26`, `curr += prev2`.
   - Shift `prev2 = prev1; prev1 = curr;`.

### 2. Optimal C++ Solution

```cpp
#include <string>
using namespace std;

class Solution {
public:
    int numDecodings(string s) {
        if (s.empty() || s[0] == '0') return 0;

        int n = static_cast<int>(s.size());
        int prev2 = 1; // dp[0]
        int prev1 = 1; // dp[1]

        for (int i = 2; i <= n; ++i) {
            int curr = 0;

            if (s[i - 1] != '0') {
                curr += prev1;
            }

            int twoDigit = (s[i - 2] - '0') * 10 + (s[i - 1] - '0');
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

- Init: `prev2 = 1` (`""`), `prev1 = 1` (`"2"`).
- `i = 2` (`"22"`):
  - `s[1] == '2' != '0'` $\rightarrow$ `curr += 1`.
  - `twoDigit = 22` in `[10, 26]` $\rightarrow$ `curr += 1` (`curr = 2`).
  - `prev2 = 1, prev1 = 2`.
- `i = 3` (`"226"`):
  - `s[2] == '6' != '0'` $\rightarrow$ `curr += 2`.
  - `twoDigit = 26` in `[10, 26]` $\rightarrow$ `curr += 1` (`curr = 3`).
  - `prev2 = 2, prev1 = 3`.

**Final Output:** `3`

### 4. Why This Works

Checking `twoDigit >= 10 && twoDigit <= 26` cleanly rejects invalid two-digit prefixes with leading zeros like `"06"` (`6 < 10`) while accepting `"10"` and `"20"`.

### 5. Important Edge Cases & Follow-Ups

- **Unpaired or consecutive zeros (`s = "06"` or `s = "100"` or `s = "30"`):** For `"100"`, at `i = 3`, `s[2] == '0'` and `twoDigit = 0` so `curr = 0` propagates cleanly to return `0`.
- **Follow-up — Wildcard `'*'` representing `'1'..'9'` (Decode Ways II, LC 639):** Multiply `prev1` by `9` on `'*'` and compute pair multipliers (`15` for `"**"`, `9` for `"1*"`, `6` for `"2*"`, `2` for `"*0".."*6"`, `1` for `"*7".."*9"`) modulo $10^9 + 7$.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass over `s` using arithmetic digit parsing (zero `substr` allocations). |
| **Space** | $O(1)$ | Tracks only two rolling integer states (`prev1` and `prev2`). |

> **Interview Pattern:** State-Gated Fibonacci DP (`curr = valid1 * prev1 + valid2 * prev2`). Parse two-digit integers arithmetically rather than calling `stoi(s.substr(...))` inside the loop.
