---
title: Single Number III
order: 159
subsection: "Bit Manipulation"
difficulty: Medium
leetcode: https://leetcode.com/problems/single-number-iii/
tags: [dsa, cpp, faang-160, bit-manipulation, arrays]
---

# LeetCode 260 — Single Number III

**LeetCode:** [Single Number III](https://leetcode.com/problems/single-number-iii/)

## Problem

Given an integer array `nums`, in which exactly **two elements appear only once** and all the other elements appear **exactly twice**. Find the two elements that appear only once. You can return the answer in **any order**. You must write an algorithm that runs in **linear runtime complexity** and uses only **constant extra space**.

**Example:**
```text
Input:  nums = {1, 2, 1, 3, 2, 5}
Output: {3, 5}
Explanation: xorAll = 3 ^ 5 = 6 (110_2); isolating its lowest set bit (010_2) splits 3 and 5 into separate XOR buckets.
```

---

## Optimal Approach: XOR-All + Lowest-Differing-Bit Bucket Partition ($O(1)$ Space)

### 1. Core Intuition

XORing the entire array yields `xorAll = a ^ b`, where `a` and `b` are the two distinct single numbers:
1. Since `a != b`, `xorAll != 0` has **at least one `1` bit**—every `1` bit in `xorAll` marks a bit position where `a` and `b` **differ** (one has `0`, the other has `1`).
2. Isolate the rightmost `1` bit using unsigned two's-complement negation: `uint32_t diffBit = xorAll & -xorAll;` (using `uint32_t` prevents signed overflow UB when `xorAll == INT_MIN`).
3. Partition all numbers in `nums` into two disjoint groups based on `(static_cast<uint32_t>(x) & diffBit) != 0`:
   - `a` and `b` are guaranteed to land in **opposite** groups.
   - Every duplicate pair `(x, x)` lands in the **same** group and cancels out, leaving `a` and `b` isolated!

### 2. Optimal C++ Solution

```cpp
#include <cstdint>
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> singleNumber(vector<int>& nums) {
        uint32_t xorAll = 0;
        for (int x : nums) {
            xorAll ^= static_cast<uint32_t>(x);
        }

        // Isolate lowest set bit safely in unsigned arithmetic (handles INT_MIN)
        uint32_t diffBit = xorAll & -xorAll;

        int a = 0;
        int b = 0;
        for (int x : nums) {
            if (static_cast<uint32_t>(x) & diffBit) {
                a ^= x;
            } else {
                b ^= x;
            }
        }

        return {a, b};
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 2, 1, 3, 2, 5}`

- Pass 1: `xorAll = 1 ^ 2 ^ 1 ^ 3 ^ 2 ^ 5 = 3 ^ 5 = 0b011 ^ 0b101 = 0b110` (`6`).
- `diffBit = 0b110 & -0b110 = 0b010` (`2`).
- Pass 2:
  - Group 1 (`bit 1 == 1`): `{2, 2, 3}` $\rightarrow$ `a = 2 ^ 2 ^ 3 = 3`.
  - Group 2 (`bit 1 == 0`): `{1, 1, 5}` $\rightarrow$ `b = 1 ^ 1 ^ 5 = 5`.
- Returns `{3, 5}`.

**Final Output:** `{3, 5}`

### 4. Why This Works

Any differing bit `diffBit` defines a binary hyperplane separating `a` and `b` while preserving twin pairs `(x, x)` on the same side, reducing the 2-unknown problem into two independent Single Number I (LC 136) subproblems.

### 5. Important Edge Cases & Follow-Ups

- **`a = INT_MIN` (`-2147483648`) and `b = 0`:** `xorAll = 0x80000000u`; computing `-xorAll` in `uint32_t` produces `0x80000000u` without signed negation UB, cleanly separating `INT_MIN` into `a` and `0` into `b`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Two linear passes over `nums`. |
| **Space** | $O(1)$ | Tracks only scalar bitmasks (`xorAll`, `diffBit`, `a`, `b`). |

> **Interview Pattern:** Differing-Bit Partition (`diffBit = xorAll & -xorAll`). Always compute `xorAll & -xorAll` on `uint32_t` in C++ so `xorAll == INT_MIN` never triggers signed overflow UB.
