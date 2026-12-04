---
title: Number of 1 Bits
order: 152
subsection: "Bit Manipulation"
difficulty: Easy
leetcode: https://leetcode.com/problems/number-of-1-bits/
tags: [dsa, cpp, faang-160, bit-manipulation]
---

# LeetCode 191 — Number of 1 Bits

**LeetCode:** [Number of 1 Bits](https://leetcode.com/problems/number-of-1-bits/)

## Problem

Given a positive integer `n`, write a function that returns the number of **set bits** (`1`s) in its binary representation (also known as the **Hamming weight**).

**Example:**
```text
Input:  n = 11
Output: 3
Explanation: Binary representation of 11 is 1011_2, which has three '1' bits.
```

---

## Optimal Approach: Brian Kernighan's Lowest-Set-Bit Clearing (`u &= u - 1`)

### 1. Core Intuition

Subtracting `1` from an unsigned integer `u` flips its **rightmost `1` bit** to `0` and turns all trailing `0` bits to its right into `1`s. Performing `u &= (u - 1)` therefore zeroes out **only the lowest set bit** while leaving every higher bit untouched—so the loop executes strictly $k$ times, where $k$ is the exact number of `1` bits!

### 2. Optimal C++ Solution

```cpp
#include <cstdint>
using namespace std;

class Solution {
public:
    int hammingWeight(int n) {
        uint32_t u = static_cast<uint32_t>(n);
        int count = 0;

        while (u != 0) {
            u &= (u - 1);
            ++count;
        }

        return count;
    }
};
```

### 3. Detailed Dry Run

**Input:** `n = 11` (`u = 0b1011`)

- Iteration 1: `u = 0b1011 & 0b1010 = 0b1010`, `count = 1`.
- Iteration 2: `u = 0b1010 & 0b1001 = 0b1000`, `count = 2`.
- Iteration 3: `u = 0b1000 & 0b0111 = 0b0000`, `count = 3`.
- Loop exits (`u == 0`) $\rightarrow$ returns `3`.

**Final Output:** `3`

### 4. Why This Works

Casting `n` to `uint32_t` guarantees well-defined unsigned subtraction even if bit 31 is set (`n < 0`), while `u &= (u - 1)` skips all zero-bit gaps in a single operation.

### 5. Important Edge Cases & Follow-Ups

- **Power of two (`n = 1024 = 2^10`):** Clears the single bit in `1` iteration (`count = 1`).
- **Follow-up — Hardware instruction / C++20 STL:** Mention `std::popcount(static_cast<uint32_t>(n))` from `<bit>` (compiles directly to a single `POPCNT` CPU instruction) and 8-bit/16-bit lookup tables when called millions of times.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(k) \le O(1)$ | Loop runs once per set bit ($k \le 32$ for 32-bit integers). |
| **Space** | $O(1)$ | Tracks only `u` and `count`. |

> **Interview Pattern:** Brian Kernighan's Bit-Clearing Trick (`u &= (u - 1)` clears the rightmost `1` bit; `u & -u` isolates it).
