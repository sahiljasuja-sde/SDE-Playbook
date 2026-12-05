---
title: Pattern 4: Bit Manipulation — Concept Guide
order: 1
subsection: DSA
---

# Pattern 4: Bit Manipulation — Concept Guide

* **Section:** Pattern 4 – Bit Manipulation
* **Priority:** **P1 – Must Do** (8 High-Yield Questions from Cheat Sheet)
* **Target Companies:** Google, Amazon, Meta, Microsoft, Apple, Bloomberg, NVIDIA, Qualcomm
* **Key Operators:** `&` (AND), `|` (OR), `^` (XOR), `~` (NOT), `<<` (left shift), `>>` (right shift)

---

## 1. Core Concept & Intuition

Bitwise operations run in **1 CPU cycle** and encode subsets, parity, flags, or arithmetic carries compactly:

### Essential Identities & Tricks
* **XOR Cancellation & Identity:** `x ^ x = 0`, `x ^ 0 = x`, and XOR is commutative/associative—duplicates pair up and cancel out!
* **Drop Lowest Set Bit:** `x & (x - 1)` clears the rightmost `1`-bit (powers of two satisfy `x > 0 && (x & (x - 1)) == 0`).
* **Isolate Lowest Set Bit:** `diffBit = mask & -mask` (using unsigned arithmetic if `mask` could be `INT_MIN`) extracts the lowest set bit.
* **Bitmask Subset Enumeration:** For `n` items (`n < 31`), iterating `mask` from `0` to `(1 << n) - 1` visits all $2^n$ subsets; bit `j` (`(mask >> j) & 1`) indicates whether item `j` is included.

---

## 2. Standard C++ Templates

### Kernighan's Bit Count
```cpp
int countSetBits(unsigned int n) {
    int count = 0;
    while (n != 0) {
        n &= (n - 1); // Clear lowest set bit
        ++count;
    }
    return count;
}

```

## 3. Master Problem Checklist (Pattern 4: Bit Manipulation)

| # | Problem | LeetCode | Difficulty | Core variation |
| ---: | --- | ---: | --- | --- |
| 1 | Single Number | LC 136 | Easy | XOR fold across array; duplicate pairs cancel to |
| 2 | Number of 1 Bits | LC 191 | Easy | n &= (n - 1) Kernighan loop counting set bits |
| 3 | Counting Bits | LC 338 | Easy | DP recurrence bits[i] = bits[i >> 1] + (i & 1) |
| 4 | Reverse Bits | LC 190 | Easy | 32-iteration shift: `res = (res << 1) |
| 5 | Single Number III | LC 260 | Medium | Total XOR a ^ b, isolate set bit diffBit, partition into two groups |
| 6 | Subsets | LC 78 | Medium | Bitmasks 0 .. (1 << n) - 1 selecting elements where (mask >> i) & 1 |
| 7 | Maximum Product of Word Lengths | LC 318 | Medium | 26-bit lowercase masks; disjoint check (mask[i] & mask[j]) == |
| 8 | Sum of Two Integers | LC 371 | Medium | Half/full adder via sum = a ^ b and carry = (a & b) << 1 until carry == |

## 04. Common Pitfalls & Interview Tips

- **Arithmetic vs. Logical Right Shift on Signed Negative Integers:** Always shift uint32_t / unsigned when reversing bits or shifting masks so sign-extension never injects 1s on the left
- **Undefined Shift Widths:** Never shift a 32-bit integer left or right by >= 32

---
