---
title: Reverse Bits
order: 154
subsection: "Bit Manipulation"
difficulty: Easy
leetcode: https://leetcode.com/problems/reverse-bits/
tags: [dsa, cpp, faang-160, bit-manipulation, divide-and-conquer]
---

# LeetCode 190 — Reverse Bits

**LeetCode:** [Reverse Bits](https://leetcode.com/problems/reverse-bits/)

## Problem

Reverse bits of a given **32-bit unsigned integer**.

**Example:**
```text
Input:  n = 00000010100101000001111010011100 (43261596)
Output:     00111001011110000010100101000000 (964176192)
Explanation: Shift bits one by one from LSB of n into LSB of rev across 32 fixed iterations.
```

---

## Optimal Approach: 32-Step Bit-Stream Shift Register ($O(1)$)

### 1. Core Intuition

Treat `n` as a 32-bit shift-out queue and `rev` as a 32-bit shift-in accumulator:
1. Initialize `uint32_t rev = 0`.
2. Repeat **exactly 32 times** (never stop early when `n == 0`, because leading zeros of `n` must become trailing zeros of `rev`!):
   - Shift `rev` left by 1 bit and OR in the current lowest bit of `n`: `rev = (rev << 1) | (n & 1u)`.
   - Logical right-shift `n >>= 1`.

### 2. Optimal C++ Solution

```cpp
#include <cstdint>
using namespace std;

class Solution {
public:
    uint32_t reverseBits(uint32_t n) {
        uint32_t rev = 0;

        for (int bit = 0; bit < 32; ++bit) {
            rev = (rev << 1) | (n & 1u);
            n >>= 1;
        }

        return rev;
    }
};
```

### 3. Detailed Dry Run

**Input:** `n = 0b0000...0110` (`6`)

- `bit = 0`: `n & 1 = 0` $\rightarrow$ `rev = 0b0`, `n = 0b0000...0011`.
- `bit = 1`: `n & 1 = 1` $\rightarrow$ `rev = 0b01`, `n = 0b0000...0001`.
- `bit = 2`: `n & 1 = 1` $\rightarrow$ `rev = 0b011`, `n = 0`.
- `bit = 3..31` (29 remaining iterations): `n & 1 = 0` shifts `0b011` left 29 times $\rightarrow$ `0b01100000...0000` (`1610612736`).

**Final Output:** `1610612736` (`0x60000000`)

### 4. Why This Works

Iterating all 32 bit positions unconditionally preserves bit positional alignment (`bit i` lands at `bit 31 - i`) regardless of leading zero padding.

### 5. Important Edge Cases & Follow-Ups

- **All zeros (`0x00000000`) or all ones (`0xFFFFFFFF`):** Returns `0x00000000` and `0xFFFFFFFF` respectively.
- **Follow-up — Function called many times (SWAR Divide-and-Conquer Masking):** Swap 16-bit halves, 8-bit bytes, 4-bit nibbles, 2-bit pairs, and adjacent bits in 5 parallel bit-mask operations (or use a 256-entry byte-reversal lookup table).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(1)$ | Fixed 32-iteration loop independent of input magnitude. |
| **Space** | $O(1)$ | Uses only a single `uint32_t` accumulator `rev`. |

> **Interview Pattern:** Fixed-Width Shift Register (`rev = (rev << 1) | (n & 1u); n >>= 1;` for all 32 bits). Never terminate on `n == 0` or trailing zeros will be lost.
