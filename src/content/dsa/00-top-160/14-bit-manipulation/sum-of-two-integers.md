---
title: Sum of Two Integers
order: 156
subsection: "Bit Manipulation"
difficulty: Medium
leetcode: https://leetcode.com/problems/sum-of-two-integers/
tags: [dsa, cpp, faang-160, bit-manipulation]
---

# LeetCode 371 — Sum of Two Integers

**LeetCode:** [Sum of Two Integers](https://leetcode.com/problems/sum-of-two-integers/)

## Problem

Given two integers `a` and `b`, return the **sum of the two integers** without using the operators `+` and `-`.

**Example:**
```text
Input:  a = 2, b = 3
Output: 5
Explanation: Half-adder XOR computes sum without carry (a ^ b), while (a & b) << 1 computes shifted carry bits until carry == 0.
```

---

## Optimal Approach: Bitwise Half-Adder Carry-Propagation Loop (UB-Free `uint32_t`)

### 1. Core Intuition

Binary addition decomposes into two parallel bitwise operations repeated until no carries remain:
- **Sum without carry:** `ua ^ ub` (adds bits modulo 2).
- **Carry bits:** `(ua & ub) << 1` (identifies columns where both bits are `1` and shifts the carry to the next higher bit position).

In C++, left-shifting a negative signed `int` (which occurs whenever adding negative numbers sets bit 31 in `carry`) is **undefined behavior**—so convert `a` and `b` to `uint32_t` first for guaranteed two's-complement wraparound, then cast back to `int` at the end.

### 2. Optimal C++ Solution

```cpp
#include <cstdint>
using namespace std;

class Solution {
public:
    int getSum(int a, int b) {
        uint32_t ua = static_cast<uint32_t>(a);
        uint32_t ub = static_cast<uint32_t>(b);

        while (ub != 0) {
            uint32_t carry = (ua & ub) << 1;
            ua ^= ub;
            ub = carry;
        }

        return static_cast<int>(ua);
    }
};
```

### 3. Detailed Dry Run

**Input:** `a = 5` (`0101_2`), `b = 3` (`0011_2`)

- Step 1: `carry = (0101 & 0011) << 1 = 0001 << 1 = 0010` (`2`); `ua = 0101 ^ 0011 = 0110` (`6`); `ub = 0010`.
- Step 2: `carry = (0110 & 0010) << 1 = 0010 << 1 = 0100` (`4`); `ua = 0110 ^ 0010 = 0100` (`4`); `ub = 0100`.
- Step 3: `carry = (0100 & 0100) << 1 = 0100 << 1 = 1000` (`8`); `ua = 0100 ^ 0100 = 0000` (`0`); `ub = 1000`.
- Step 4: `carry = (0000 & 1000) << 1 = 0`; `ua = 0000 ^ 1000 = 1000` (`8`); `ub = 0`.
- Loop ends $\rightarrow$ returns `8`.

**Final Output:** `8`

### 4. Why This Works

Each iteration moves the lowest set carry bit at least one bit position to the left, so `ub` is guaranteed to reach `0` within at most 32 iterations even when adding negative two's-complement numbers.

### 5. Important Edge Cases & Follow-Ups

- **Negative inputs (`a = -1, b = 1`):** `ua = 0xFFFFFFFF`, `ub = 0x00000001` $\rightarrow$ carry ripples across all 32 bits and wraps cleanly in `uint32_t` to `0x00000000` (`0`).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(1)$ | Carry propagates at most 32 bit positions ($\le 32$ loop iterations). |
| **Space** | $O(1)$ | Uses only unsigned 32-bit register variables (`ua`, `ub`, `carry`). |

> **Interview Pattern:** Iterative Half-Adder (`carry = (ua & ub) << 1; ua ^= ub; ub = carry;`). Always perform `<< 1` on `uint32_t` in C++ to avoid signed left-shift UB on negative operands.
