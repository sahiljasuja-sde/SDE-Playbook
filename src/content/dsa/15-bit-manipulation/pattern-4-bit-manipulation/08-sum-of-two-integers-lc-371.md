---
title: Sum of Two Integers – LeetCode 371 (Medium)
order: 9
subsection: DSA
---

# Sum of Two Integers – LeetCode 371 (Medium)

* **LeetCode Link:** [LeetCode 371 – Sum of Two Integers](https://leetcode.com/problems/sum-of-two-integers/)
* **Section & Pattern:** Pattern 4 – Bit Manipulation | Bitwise Half-Adder Carry Loop
* **Difficulty:** Medium
* **Priority:** **P2 – Important**
* **Companies:** Meta, Amazon, Google, Microsoft, Apple, Bloomberg

---

## 1. Problem Statement
Given two integers `a` and `b`, **return the sum of the two integers without using the operators `+` and `-`**.

---

## 2. Key Intuition: XOR Gives Sum Without Carry; `(a & b) << 1` Gives Shifted Carry

In binary addition at each bit position:
* **`a ^ b`** computes the **bit-wise sum ignoring carries** (`0^0=0, 0^1=1, 1^0=1, 1^1=0`).
* **`a & b`** identifies every bit position where **both** `a` and `b` have `1` (generating a carry into the **next higher bit**), so shifting left by `1` (`(a & b) << 1`) gives the **carry bits** to add in!

Repeat until `carry == 0`:
1. `uint32_t sumNoCarry = uA ^ uB;`
2. `uint32_t carry = (uA & uB) << 1;`
3. `uA = sumNoCarry; uB = carry;`

Using `uint32_t` avoids signed left-shift overflow on negative numbers and works cleanly with two's complement representation!

---

## 3. Detailed Step-by-Step Walkthrough

Consider `a = 3` (`0011`) and `b = 2` (`0010`):
* Iter 1: `sumNoCarry = 0011 ^ 0010 = 0001` (`1`); `carry = (0011 & 0010) << 1 = 0010 << 1 = 0100` (`4`). Now `uA = 1, uB = 4`.
* Iter 2: `sumNoCarry = 0001 ^ 0100 = 0101` (`5`); `carry = (0001 & 0100) << 1 = 0`. Now `uA = 5, uB = 0`.
* `carry == 0` $\to$ return `static_cast<int>(uA)` = **`5`**.

---

## 4. C++ Solution ($O(1)$ Time — at Most 32 Steps, $O(1)$ Space)

```cpp
#include <cstdint>
using namespace std;

class Solution {
public:
    int getSum(int a, int b) {
        uint32_t uA = static_cast<uint32_t>(a);
        uint32_t uB = static_cast<uint32_t>(b);

        while (uB != 0U) {
            uint32_t sumWithoutCarry = uA ^ uB;
            uint32_t carry = (uA & uB) << 1;
            uA = sumWithoutCarry;
            uB = carry;
        }

        return static_cast<int>(uA);
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(1)$ — at most 32 carry propagation steps for 32-bit integers.

**Space Complexity:** $O(1)$.

## 6. Common Mistakes to Avoid

Left-shifting a signed negative int ((a & b) << 1): Undefined behavior in C++ if a sign bit is shifted; always use uint32_t.

## 7. Interview Follow-Ups & Q&A

**Q:** How would you implement subtraction a - b using the exact same bitwise building blocks?

**A:** Subtracting b is adding the two's complement of b (~b + 1), so call getSum(a, getSum(~b, 1)).
---

That completes **Pattern 4: Bit Manipulation**! Reply **`next`** for **Batch 5** to begin **Pattern 5: Greedy Algorithms** (**Concept Guide + Jump Game (LC 55), Jump Game II (LC 45), Gas Station (LC 134), and Task Scheduler (LC 621)**)!
