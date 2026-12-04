---
title: Count Special Integers
order: 1104
difficulty: Hard
leetcode: https://leetcode.com/problems/count-special-integers/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, digit-dp, bitmask, memoization]
subsection: "Dynamic Programming - Bitmask, Digit, and Advanced DP"
---

# LeetCode 2376 — Count Special Integers

**LeetCode:** [Count Special Integers](https://leetcode.com/problems/count-special-integers/)

## Problem

We call a positive integer **special** if all of its digits are **distinct**. Given a **positive** integer `n`, return *the number of special integers that belong to the interval `[1, n]`*.

**Example:**
```text
Input:  n = 20
Output: 19
Explanation: All integers from 1 to 20 are special except 11 (total = 19).
```

---

## Optimal Approach: Used-Digit Bitmask Digit DP ($O(\log_{10} N \cdot 2^{10} \cdot 10)$)

### 1. Core Intuition

Combine **Digit DP `(pos, tight, started)`** with a **10-bit used-digit bitmask `mask`** (`0 <= mask < 1024`) tracking which digits `0 .. 9` have already appeared in the number:
- At position `pos`, `limit = tight ? (upper[pos] - '0') : 9`.
- For each candidate digit `d` in `0 .. limit`:
  - **Still in leading zeros (`!started && d == 0`):** Do **not** set bit `0` in `mask` (leading zeros do not count as using the digit `'0'`!) and recurse `dfs(pos + 1, mask, false, false)`.
  - **Active digit (`started || d > 0`):** Proceed only if `!(mask & (1 << d))`, transitioning to `dfs(pos + 1, mask | (1 << d), tight && (d == limit), true)`.

### 2. Optimal C++ Solution

```cpp
#include <cstring>
#include <string>
using namespace std;

class Solution {
    string upper;
    int memo[11][1024][2][2];

    int dfs(int pos, int mask, bool tight, bool started) {
        if (pos == static_cast<int>(upper.size())) {
            return started ? 1 : 0;
        }
        if (memo[pos][mask][tight][started] != -1) {
            return memo[pos][mask][tight][started];
        }

        int limit = tight ? (upper[pos] - '0') : 9;
        int ways = 0;

        for (int d = 0; d <= limit; ++d) {
            if (!started && d == 0) {
                // Leading zero: do not mark digit 0 as used in `mask`
                ways += dfs(pos + 1, mask, false, false);
            } else if ((mask & (1 << d)) == 0) {
                bool nextTight = tight && (d == limit);
                ways += dfs(pos + 1, mask | (1 << d), nextTight, true);
            }
        }

        return memo[pos][mask][tight][started] = ways;
    }

public:
    int countSpecialNumbers(int n) {
        upper = to_string(n);
        memset(memo, -1, sizeof(memo));
        return dfs(0, 0, true, false);
    }
};
```

### 3. Detailed Dry Run

**Input:** `n = 20` (`upper = "20"`, `L = 2`)

- `pos = 0` (`limit = 2`):
  - `d = 0` (`!started`): `dfs(1, 0, false, false)` tries `d = 1..9` at `pos = 1` $\rightarrow$ **`9`** single-digit numbers (`1..9`).
  - `d = 1` (`tight = false, mask = 0b0010`): `dfs(1, 0b0010, false, true)` tries `d in {0, 2..9}` $\rightarrow$ **`9`** numbers (`10, 12..19`; `11` skipped because bit `1` is set).
  - `d = 2` (`tight = true, mask = 0b0100`): `dfs(1, 0b0100, true, true)` tries `d = 0` $\rightarrow$ **`1`** number (`20`).
- Total = `9 + 9 + 1 = 19`.

**Final Output:** `19`

### 4. Why This Works

Keeping `mask` untouched while `!started && d == 0` ensures numbers like `10` or `205` are still allowed to use the digit `'0'` later in non-leading positions.

### 5. Important Edge Cases & Follow-Ups

- **Single digit (`n = 5`):** `dfs` counts `1..5`, returning `5`.
- **Follow-up — Numbers With Repeated Digits (LC 1012):** Simply return `n - countSpecialNumbers(n)`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(\log_{10} N \cdot 2^{10} \cdot 10)$ | At most $10 \cdot 1024 \cdot 4$ states, each iterating over at most 10 digits. |
| **Space** | $O(\log_{10} N \cdot 2^{10})$ | Fixed `11 x 1024 x 2 x 2` integer memoization array. |

> **Interview Pattern:** Bitmask-Constrained Digit DP (`dfs(pos, usedDigitMask, tight, started)` — never mark bit `0` while `!started`).
