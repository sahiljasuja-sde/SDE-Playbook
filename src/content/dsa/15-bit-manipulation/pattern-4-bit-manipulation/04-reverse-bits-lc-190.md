---
title: Reverse Bits – LeetCode 190 (Easy)
order: 5
subsection: DSA
---

# Reverse Bits – LeetCode 190 (Easy)

* **LeetCode Link:** [LeetCode 190 – Reverse Bits](https://leetcode.com/problems/reverse-bits/)
* **Section & Pattern:** Pattern 4 – Bit Manipulation | Bit-by-Bit Shift & Accumulate
* **Difficulty:** Easy
* **Priority:** **P1 – Must Do**
* **Companies:** Apple, Amazon, Microsoft, Meta, Google, Bloomberg

---

## 1. Problem Statement
**Reverse bits of a given 32-bit unsigned integer.**

---

## 2. Key Intuition: Shift `res` Left and Pull LSB of `x` Right for All 32 Bits

Initialize `uint32_t res = 0;` and `uint32_t x = static_cast<uint32_t>(n);`. Repeat **32 times**:
1. Shift `res` left by `1` (`res <<= 1;`) to make room at bit `0`.
2. Extract the lowest bit of `x` (`x & 1U`) and OR it into `res` (`res |= (x & 1U);`).
3. Shift `x` right by `1` (`x >>= 1;`) to advance to the next bit.

After 32 steps, the first bit extracted from `x` (bit `0`) sits at bit `31` of `res`, and the last bit extracted (bit `31`) sits at bit `0` of `res`.

---

## 3. Detailed Step-by-Step Walkthrough

On a 4-bit example `x = 0b1010` (`res = 0b0000`):
* Iter 1: `res = 0b0000`, `x & 1 = 0` $\to$ `res = 0b0000`, `x = 0b0101`.
* Iter 2: `res = 0b0000`, `x & 1 = 1` $\to$ `res = 0b0001`, `x = 0b0010`.
* Iter 3: `res = 0b0010`, `x & 1 = 0` $\to$ `res = 0b0010`, `x = 0b0001`.
* Iter 4: `res = 0b0100`, `x & 1 = 1` $\to$ `res = 0b0101`, `x = 0b0000`.
Result is `0b0101` (exact reversal of `0b1010`).

---

## 4. C++ Solution ($O(1)$ Time — 32 Iterations, $O(1)$ Space)

```cpp
#include <cstdint>
using namespace std;

class Solution {
public:
    uint32_t reverseBits(uint32_t n) {
        uint32_t res = 0;
        for (int bit = 0; bit < 32; ++bit) {
            res = (res << 1) | (n & 1U);
            n >>= 1;
        }
        return res;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(1)$ — fixed loop of 32 iterations.

**Space Complexity:** $O(1)$.

## 6. Common Mistakes to Avoid

Using a signed int and shifting right: Can trigger implementation-defined behavior or sign-bit issues; always use uint32_t.

## 7. Interview Follow-Ups & Q&A

**Q:** How would you optimize if reverseBits is called millions of times?

**A:** Cache reversed 8-bit bytes in a 256-entry lookup table and combine 4 bytes with shifts (rev8[b0] << 24 | rev8[b1] << 16 | rev8[b2] << 8 | rev8[b3]).
---

Reply **`next`** for **Batch 4** (completing **Pattern 4: Bit Manipulation** with **#5 Single Number III (LC 260)**, **#6 Subsets (LC 78)**, **#7 Maximum Product of Word Lengths (LC 318)**, and **#8 Sum of Two Integers (LC 371)**)!
