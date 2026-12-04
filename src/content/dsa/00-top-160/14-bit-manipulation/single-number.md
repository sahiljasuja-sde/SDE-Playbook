---
title: Single Number
order: 151
subsection: "Bit Manipulation"
difficulty: Easy
leetcode: https://leetcode.com/problems/single-number/
tags: [dsa, cpp, faang-160, bit-manipulation, arrays]
---

# LeetCode 136 — Single Number

**LeetCode:** [Single Number](https://leetcode.com/problems/single-number/)

## Problem

Given a **non-empty** array of integers `nums`, every element appears **twice** except for one. Find that single one. You must implement a solution with a **linear runtime complexity** and use only **constant extra space**.

**Example:**
```text
Input:  nums = {4, 1, 2, 1, 2}
Output: 4
Explanation: Bitwise XOR is commutative and associative; duplicate pairs cancel (x ^ x = 0), leaving 0 ^ 4 = 4.
```

---

## Optimal Approach: Bitwise XOR Algebraic Cancellation ($O(1)$ Space)

### 1. Core Intuition

Bitwise XOR (`^`) forms an Abelian group over 32-bit integers with three algebraic identities:
1. **Self-inverse:** $x \oplus x = 0$
2. **Identity:** $x \oplus 0 = x$
3. **Commutativity & Associativity:** $a \oplus b \oplus a = (a \oplus a) \oplus b = 0 \oplus b = b$

Accumulating `ans ^= x` across all elements cancels every duplicated value to `0`, leaving the unique element isolated in `ans`.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int singleNumber(vector<int>& nums) {
        int ans = 0;
        for (int x : nums) {
            ans ^= x;
        }
        return ans;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {4, 1, 2, 1, 2}`

- Init: `ans = 0`.
- `x = 4`: `ans = 0 ^ 4 = 4` (`100_2`).
- `x = 1`: `ans = 4 ^ 1 = 5` (`101_2`).
- `x = 2`: `ans = 5 ^ 2 = 7` (`111_2`).
- `x = 1`: `ans = 7 ^ 1 = 6` (`110_2`).
- `x = 2`: `ans = 6 ^ 2 = 4` (`100_2`).

**Final Output:** `4`

### 4. Why This Works

Each bit position `0..31` independently computes parity (`sum of bits mod 2`), so any number appearing an even number of times contributes `0` to every bit column while the unique number preserves its exact bit pattern.

### 5. Important Edge Cases & Follow-Ups

- **Negative integers (`nums = {-3, 5, -3}`):** Two's-complement bit patterns cancel identically under `^`, returning `5`.
- **Follow-up — Elements appear 3 times except one (LC 137) or two unique elements (LC 260):** Generalize to mod-3 bit-plane counters (LC 137) or partition by the lowest set bit of `xorAll` (LC 260).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass executing one XOR instruction per element. |
| **Space** | $O(1)$ | Uses a single integer accumulator `ans`. |

> **Interview Pattern:** XOR Pairwise Cancellation (`a ^ a = 0`, `a ^ 0 = a`). Default $O(1)$-space primitive whenever elements appear in even multiplicities except one.
