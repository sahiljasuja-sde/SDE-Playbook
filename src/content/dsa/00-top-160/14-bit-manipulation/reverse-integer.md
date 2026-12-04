---
title: Reverse Integer
order: 157
subsection: "Bit Manipulation"
difficulty: Medium
leetcode: https://leetcode.com/problems/reverse-integer/
tags: [dsa, cpp, faang-160, bit-manipulation, math]
---

# LeetCode 7 — Reverse Integer

**LeetCode:** [Reverse Integer](https://leetcode.com/problems/reverse-integer/)

## Problem

Given a signed 32-bit integer `x`, return `x` with its digits reversed. If reversing `x` causes the value to go outside the signed 32-bit integer range `[-2^31, 2^31 - 1]`, then return `0`. **Assume the environment does not allow you to store 64-bit integers (signed or unsigned).**

**Example:**
```text
Input:  x = -123
Output: -321
Explanation: Pop digits via x % 10 and guard rev * 10 + digit against INT_MAX / 10 and INT_MIN / 10 before multiplying.
```

---

## Optimal Approach: Pre-Multiplication 32-Bit Bounds Guard ($O(1)$ Space)

### 1. Core Intuition

Since 64-bit types (`long long`) are disallowed by the problem constraint, validate whether `rev * 10 + digit` will stay inside `[INT_MIN, INT_MAX]` (`[-2147483648, 2147483647]`) **before** executing the multiplication:
1. Extract the last signed digit `int digit = x % 10` (in C++, `-123 % 10 == -3`) and truncate `x /= 10`.
2. **Positive overflow check (`INT_MAX = 2147483647`):** If `rev > INT_MAX / 10` or `(rev == INT_MAX / 10 && digit > 7)`, return `0`.
3. **Negative underflow check (`INT_MIN = -2147483648`):** If `rev < INT_MIN / 10` or `(rev == INT_MIN / 10 && digit < -8)`, return `0`.
4. Commit `rev = rev * 10 + digit`.

### 2. Optimal C++ Solution

```cpp
#include <climits>
using namespace std;

class Solution {
public:
    int reverse(int x) {
        int rev = 0;

        while (x != 0) {
            int digit = x % 10;
            x /= 10;

            if (rev > INT_MAX / 10 || (rev == INT_MAX / 10 && digit > 7)) {
                return 0;
            }
            if (rev < INT_MIN / 10 || (rev == INT_MIN / 10 && digit < -8)) {
                return 0;
            }

            rev = rev * 10 + digit;
        }

        return rev;
    }
};
```

### 3. Detailed Dry Run

**Input:** `x = 1534236469` (`INT_MAX = 2147483647`)

- Pops digits `9, 6, 4, 6, 3, 2, 4, 3, 5` $\rightarrow$ `rev = 964632435`, remaining `x = 1`.
- Final step: `digit = 1`, `rev = 964632435 > INT_MAX / 10 (214748364)` $\rightarrow$ triggers overflow guard and returns `0`!

**Final Output:** `0`

### 4. Why This Works

Checking `rev > INT_MAX / 10` and `rev < INT_MIN / 10` prior to `rev * 10 + digit` prevents signed integer overflow undefined behavior strictly within 32-bit `int` arithmetic.

### 5. Important Edge Cases & Follow-Ups

- **`x = INT_MIN` (`-2147483648`):** Never negate `x` (which would overflow `INT_MAX`); C++ signed `%` and `/` handle negative digits directly until `rev = -846384741 < INT_MIN / 10`, returning `0`.
- **Trailing zeros (`x = 120`):** First pop gives `rev = 0 * 10 + 0 = 0`, naturally dropping leading zeros to return `21`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(\log_{10} |x|)$ | Processes at most 10 decimal digits for any 32-bit integer ($O(1)$). |
| **Space** | $O(1)$ | Uses strictly 32-bit scalar integers (`rev`, `digit`). |

> **Interview Pattern:** Pre-Operation Overflow Guard (`rev > INT_MAX / 10` before `rev * 10 + digit`). Essential C++ idiom whenever 64-bit widening is prohibited.
