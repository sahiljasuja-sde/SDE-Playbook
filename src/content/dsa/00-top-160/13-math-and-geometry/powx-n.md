---
title: Pow(x, n)
order: 148
subsection: "Math & Geometry"
difficulty: Medium
leetcode: https://leetcode.com/problems/powx-n/
tags: [dsa, cpp, faang-160, math, binary-exponentiation, recursion]
---

# LeetCode 50 — Pow(x, n)

**LeetCode:** [Pow(x, n)](https://leetcode.com/problems/powx-n/)

## Problem

Implement `pow(x, n)`, which calculates `x` raised to the power `n` (i.e., $x^n$).

**Example:**
```text
Input:  x = 2.00000, n = 10
Output: 1024.00000
Explanation: Binary exponentiation squares x at each bit of n = 10 (1010_2) to compute x^2 * x^8 in O(log n) multiplications.
```

---

## Optimal Approach: Iterative Binary Exponentiation with `long long` Sign Guard

### 1. Core Intuition

Write the non-negative exponent $e = |n|$ in binary: $e = \sum_{k} b_k 2^k$ ($b_k \in \{0, 1\}$). Then:
$$x^e = \prod_{b_k = 1} x^{2^k}$$
1. **32-bit `INT_MIN` overflow guard:** Promote `long long exp = n;` *before* negating negative exponents, because `-(-2147483648)` overflows a signed 32-bit `int`!
2. If `exp < 0`, invert the base (`x = 1.0 / x`) and negate `exp = -exp`.
3. Loop while `exp > 0`:
   - If the lowest bit is set (`exp & 1`), multiply `result *= x`.
   - Square the running base (`x *= x`) and right-shift `exp >>= 1`.

### 2. Optimal C++ Solution

```cpp
class Solution {
public:
    double myPow(double x, int n) {
        long long exp = n;
        if (exp < 0) {
            x = 1.0 / x;
            exp = -exp;
        }

        double result = 1.0;
        while (exp > 0) {
            if (exp & 1LL) {
                result *= x;
            }
            x *= x;
            exp >>= 1;
        }

        return result;
    }
};
```

### 3. Detailed Dry Run

**Input:** `x = 2.0`, `n = -3`

- `exp = -3 < 0` $\rightarrow$ `x = 0.5`, `exp = 3` (`11_2`), `result = 1.0`.
- Bit 0 (`exp = 3`, odd): `result = 1.0 * 0.5 = 0.5`, `x = 0.25`, `exp = 1`.
- Bit 1 (`exp = 1`, odd): `result = 0.5 * 0.25 = 0.125`, `x = 0.0625`, `exp = 0`.
- Returns `0.125`.

**Final Output:** `0.125`

### 4. Why This Works

Squaring `x` on every right-shift maintains the invariant that at iteration `k`, `x` equals the original base raised to $2^k$, accumulating only the powers corresponding to `1`-bits in `exp`.

### 5. Important Edge Cases & Follow-Ups

- **`n = INT_MIN` (`-2147483648`) with `x = 1.0` or `x = 2.0`:** Promoting to `long long exp = n` avoids signed integer negation UB cleanly.
- **`n = 0` (`pow(x, 0)`):** `while (exp > 0)` skips immediately and returns `1.0`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(\log |n|)$ | Halves `exp` on each loop iteration ($\le 32$ iterations). |
| **Space** | $O(1)$ | Iterative bit-shift implementation avoids $O(\log n)$ recursion stack frames. |

> **Interview Pattern:** Binary Exponentiation (`if (exp & 1) res *= x; x *= x; exp >>= 1;`) + `long long exp = n` to prevent `-INT_MIN` overflow.
