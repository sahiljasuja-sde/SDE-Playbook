---
title: Bitwise AND of Numbers Range
order: 160
subsection: "Bit Manipulation"
difficulty: Medium
leetcode: https://leetcode.com/problems/bitwise-and-of-numbers-range/
tags: [dsa, cpp, faang-160, bit-manipulation]
---

# LeetCode 201 — Bitwise AND of Numbers Range

**LeetCode:** [Bitwise AND of Numbers Range](https://leetcode.com/problems/bitwise-and-of-numbers-range/)

## Problem

Given two integers `left` and `right` that represent the range `[left, right]`, return the **bitwise AND of all numbers in this range, inclusive**.

**Example:**
```text
Input:  left = 5, right = 7
Output: 4
Explanation: 5 (101_2) & 6 (110_2) & 7 (111_2) = 4 (100_2) — the common binary prefix of 5 and 7.
```

---

## Optimal Approach: Common Binary Prefix via Brian Kernighan Right-Edge Clearing ($O(1)$)

### 1. Core Intuition

When incrementing through all consecutive integers from `left` to `right`, any bit position where `left` and `right` differ **must flip between `0` and `1` at least once** inside `[left, right]`, forcing that bit column—and every lower bit column to its right—to `0` in the range AND. Thus, the bitwise AND of `[left, right]` equals the **longest common binary prefix** of `left` and `right`:
- Repeatedly strip the lowest set bit from `right` (`right &= (right - 1)`) while `left < right`.
- Once `right <= left`, every differing suffix bit has been zeroed out, leaving the exact shared prefix in `right`!

### 2. Optimal C++ Solution

```cpp
class Solution {
public:
    int rangeBitwiseAnd(int left, int right) {
        while (left < right) {
            right &= (right - 1);
        }
        return right;
    }
};
```

### 3. Detailed Dry Run

**Input:** `left = 5` (`0b101`), `right = 7` (`0b111`)

- Iteration 1 (`5 < 7`): `right = 0b111 & 0b110 = 0b110` (`6`).
- Iteration 2 (`5 < 6`): `right = 0b110 & 0b101 = 0b100` (`4`).
- Loop exits (`5 < 4` is `false`) $\rightarrow$ returns `4`.

**Final Output:** `4`

### 4. Why This Works

Clearing the rightmost `1` bit of `right` jumps straight from `right` to the largest integer $< \text{right}$ that clears that bit position, skipping all intermediate zero bits in $O(\text{set bits}) \le 32$ steps.

### 5. Important Edge Cases & Follow-Ups

- **Single-element range (`left == right`, e.g., `[0, 0]` or `[INT_MAX, INT_MAX]`):** Loop condition `left < right` is `false` immediately and returns `right`.
- **Range spanning a power-of-two boundary (`left = 3 (011_2), right = 4 (100_2)`):** Iteration 1 sets `right = 4 & 3 = 0`, returning `0`.
- **Alternative formulation:** Right-shift both `left >>= 1; right >>= 1; ++shift;` while `left < right`, then return `left << shift`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(1)$ | Clears at most 31 set bits in `right` ($\le 31$ iterations). |
| **Space** | $O(1)$ | Operates directly on the input parameters. |

> **Interview Pattern:** Range Bitwise AND = Longest Common Binary Prefix (`while (left < right) right &= (right - 1);`).
