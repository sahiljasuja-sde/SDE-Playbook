---
title: Plus One
order: 147
subsection: "Math & Geometry"
difficulty: Easy
leetcode: https://leetcode.com/problems/plus-one/
tags: [dsa, cpp, faang-160, math, arrays]
---

# LeetCode 66 — Plus One

**LeetCode:** [Plus One](https://leetcode.com/problems/plus-one/)

## Problem

You are given a **large integer** represented as an integer array `digits`, where each `digits[i]` is the $i$-th digit of the integer (ordered from most significant to least significant in left-to-right order, with no leading zeros). Increment the large integer by one and return the *resulting array of digits*.

**Example:**
```text
Input:  digits = {1, 2, 9}
Output: {1, 3, 0}
Explanation: Trailing 9 rolls over to 0 and increments the preceding 2 to 3 with early return.
```

---

## Optimal Approach: Right-to-Left Carry Propagation with $O(1)$ All-Nines Resize

### 1. Core Intuition

Adding `1` propagates a carry right-to-left only across consecutive trailing `9`s:
1. Scan `i` backward from `n - 1` down to `0`:
   - If `digits[i] < 9`, increment `++digits[i]` and `return digits` immediately (carry terminates!).
   - Otherwise (`digits[i] == 9`), set `digits[i] = 0` and continue left.
2. If the loop finishes without returning, **every** digit in `digits` was `9` (so `digits` is now `{0, 0, ..., 0}`). Instead of calling `digits.insert(digits.begin(), 1)` (which shifts $n$ elements), overwrite `digits[0] = 1` and call `digits.push_back(0)` in $O(1)$ amortized time!

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> plusOne(vector<int>& digits) {
        int n = static_cast<int>(digits.size());

        for (int i = n - 1; i >= 0; --i) {
            if (digits[i] < 9) {
                ++digits[i];
                return digits;
            }
            digits[i] = 0;
        }

        // All digits were 9 (e.g., 999 -> 1000)
        digits[0] = 1;
        digits.push_back(0);
        return digits;
    }
};
```

### 3. Detailed Dry Run

**Input:** `digits = {9, 9, 9}`

- `i = 2`: `digits[2] == 9` $\rightarrow$ `digits[2] = 0`.
- `i = 1`: `digits[1] == 9` $\rightarrow$ `digits[1] = 0`.
- `i = 0`: `digits[0] == 9` $\rightarrow$ `digits[0] = 0`.
- Loop ends: `digits[0] = 1`, `digits.push_back(0)` $\rightarrow$ `digits = {1, 0, 0, 0}`.

**Final Output:** `{1, 0, 0, 0}`

### 4. Why This Works

Overflow past the most significant digit occurs *exclusively* when all $n$ digits are `9`, producing `1` followed by $n$ zeros—so setting `digits[0] = 1` and appending `0` constructs `{1, 0, ..., 0}` without shifting elements.

### 5. Important Edge Cases & Follow-Ups

- **No carry (`digits = {4, 3, 2, 1}`):** Increments `digits[3]` to `2` and returns immediately on the very first iteration ($O(1)$ best-case time).
- **Follow-up — Add Binary (LC 67) / Add Two Numbers (LC 2):** Generalize `carry` to an explicit integer `carry = 1` when adding two arbitrary-length operands.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single right-to-left scan ($O(1)$ amortized when the last digit `< 9`). |
| **Space** | $O(1)$ | Mutates `digits` in-place (at most one `push_back` when all digits are `9`). |

> **Interview Pattern:** Early-Exit Right-to-Left Carry + `digits[0] = 1; digits.push_back(0);` on all-9 overflow.
