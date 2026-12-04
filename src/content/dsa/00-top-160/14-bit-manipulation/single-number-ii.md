---
title: Single Number II
order: 158
subsection: "Bit Manipulation"
difficulty: Medium
leetcode: https://leetcode.com/problems/single-number-ii/
tags: [dsa, cpp, faang-160, bit-manipulation, arrays]
---

# LeetCode 137 — Single Number II

**LeetCode:** [Single Number II](https://leetcode.com/problems/single-number-ii/)

## Problem

Given an integer array `nums` where every element appears **three times** except for one, which appears **exactly once**. Find the single element and return it. You must implement a solution with a **linear runtime complexity** and use only **constant extra space**.

**Example:**
```text
Input:  nums = {0, 1, 0, 1, 0, 1, 99}
Output: 99
Explanation: Tracking bit counts modulo 3 across two bitmasks (ones, twos) resets every triple to (0, 0), leaving the single element in ones.
```

---

## Optimal Approach: Two-Register Modulo-3 Digital Logic State Machine ($O(1)$ Space)

### 1. Core Intuition

For each bit position `0..31`, we want to count incoming `1` bits **modulo 3** (`00 -> 01 -> 10 -> 00`). Represent the 2-bit modulo-3 counter across all 32 bit columns simultaneously using two integers `ones` (bit 0 of count) and `twos` (bit 1 of count):
1. `ones = (ones ^ x) & ~twos;` — toggles `ones` on incoming `1` bits unless `twos` is already `1` (state `10` transitions to `00`, not `11`).
2. `twos = (twos ^ x) & ~ones;` — toggles `twos` on incoming `1` bits unless the updated `ones` is now `1` (state `00 -> 01` leaves `twos = 0`, `01 -> 10` sets `twos = 1`, `10 -> 00` clears `twos = 0`).
3. After scanning all elements, every element appearing $3k$ times leaves `(ones, twos) = (0, 0)`, while the single element (`count % 3 == 1`) sits cleanly in `ones`.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int singleNumber(vector<int>& nums) {
        int ones = 0;
        int twos = 0;

        for (int x : nums) {
            ones = (ones ^ x) & ~twos;
            twos = (twos ^ x) & ~ones;
        }

        return ones;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {2, 2, 3, 2}` (`2 = 10_2`, `3 = 11_2`)

- Init: `ones = 00_2, twos = 00_2`.
- `x = 2 (10_2)`:
  - `ones = (00 ^ 10) & ~00 = 10_2`
  - `twos = (00 ^ 10) & ~10 = 00_2`
- `x = 2 (10_2)`:
  - `ones = (10 ^ 10) & ~00 = 00_2`
  - `twos = (00 ^ 10) & ~00 = 10_2`
- `x = 3 (11_2)`:
  - `ones = (00 ^ 11) & ~10 = 01_2`
  - `twos = (10 ^ 11) & ~01 = 00_2`
- `x = 2 (10_2)`:
  - `ones = (01 ^ 10) & ~00 = 11_2` (`3`)
  - `twos = (00 ^ 10) & ~11 = 00_2`
- Returns `ones = 3`.

**Final Output:** `3`

### 4. Why This Works

Bitwise operations process all 32 bit lanes in parallel without branches, implementing 32 independent 3-state finite automata in two CPU registers.

### 5. Important Edge Cases & Follow-Ups

- **Negative numbers (`nums = {-2, -2, 1, -2}`):** Sign bit (bit 31) cycles through modulo 3 identically, returning `1`.
- **Follow-up — Generalize to "every element appears $K$ times except one appearing $M$ times":** Loop `bit = 0..31`, sum `(static_cast<uint32_t>(x) >> bit) & 1u` across `nums`, and set bit `bit` in `ans` if `bitSum % K != 0` ($O(32n)$ time, $O(1)$ space).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single pass executing 4 bitwise instructions per element. |
| **Space** | $O(1)$ | Uses only two integer state registers (`ones` and `twos`). |

> **Interview Pattern:** Parallel Bit-Plane Modulo-3 Counter (`ones = (ones ^ x) & ~twos; twos = (twos ^ x) & ~ones;`). Mention the 32-bit `bitSum % K` loop if asked how to generalize beyond $K = 3$.
