---
title: Single Number III – LeetCode 260 (Medium)
order: 6
subsection: DSA
---

# Single Number III – LeetCode 260 (Medium)

* **LeetCode Link:** [LeetCode 260 – Single Number III](https://leetcode.com/problems/single-number-iii/)
* **Section & Pattern:** Pattern 4 – Bit Manipulation | XOR Partition by Differing Bit
* **Difficulty:** Medium
* **Priority:** **P2 – Important**
* **Companies:** Amazon, Meta, Google, Microsoft, Apple, Bloomberg

---

## 1. Problem Statement
Given an integer array `nums`, in which **exactly two elements appear only once** and **all the other elements appear exactly twice**.

**Find the two elements that appear only once.** You can return the answer in **any order**.

Your algorithm must run in **$O(N)$ linear runtime** and use **only $O(1)$ constant extra space**.

### Examples
* **Example 1:** `nums = [1, 2, 1, 3, 2, 5]` $\rightarrow$ Output: **`[3, 5]`** (or `[5, 3]`).
* **Example 2:** `nums = [-1, 0]` $\rightarrow$ Output: **`[-1, 0]`**.
* **Example 3:** `nums = [0, 1]` $\rightarrow$ Output: **`[1, 0]`**.

---

## 2. Key Intuition: Isolate a Bit Where `a` and `b` Differ, Then XOR Two Buckets

Let `a` and `b` (`a != b`) be the two unique numbers:
1. XOR all elements of `nums` into `uint32_t xorAll = 0;`. All duplicate pairs cancel out, leaving:
   $$\text{xorAll} = a \oplus b$$
2. Since `a != b`, `xorAll != 0`—there is at least one bit position where `a` and `b` have **opposite bits** (`0` vs `1`).
3. Isolate the **lowest set bit** of `xorAll`:
   `uint32_t diffBit = xorAll & (~xorAll + 1U);` (safe in unsigned arithmetic even when `xorAll == 0x80000000U`).
4. Partition every number `x` in `nums` into **two virtual groups** based on `(static_cast<uint32_t>(x) & diffBit) != 0`:
   * Identical duplicate numbers have the **same bit** at `diffBit`, so both copies land in the **same** bucket and cancel out via XOR.
   * `a` and `b` have **different bits** at `diffBit`, so `a` lands in one bucket and `b` lands in the other!
   * XORing each bucket independently yields `a` and `b` in $O(N)$ time and $O(1)$ space.

---

## 3. Detailed Step-by-Step Walkthrough

Consider `nums = [1, 2, 1, 3, 2, 5]`:
1. `xorAll` = `1 ^ 2 ^ 1 ^ 3 ^ 2 ^ 5 = 3 ^ 5 = 6` (`0110` in binary).
2. `diffBit = 6 & (-6) = 2` (`0010` in binary — bit `1` differs between `3` (`0011`) and `5` (`0101`)).
3. Bucket A (`(x & 2) != 0`): `[2, 2, 3]` $\to$ `2 ^ 2 ^ 3 = 3`.
4. Bucket B (`(x & 2) == 0`): `[1, 1, 5]` $\to$ `1 ^ 1 ^ 5 = 5`.
5. Return **`{3, 5}`**.

---

## 4. C++ Solution ($O(N)$ Time, $O(1)$ Space)

```cpp
#include <vector>
#include <cstdint>
using namespace std;

class Solution {
public:
    vector<int> singleNumber(vector<int>& nums) {
        uint32_t xorAll = 0;
        for (int num : nums) {
            xorAll ^= static_cast<uint32_t>(num);
        }

        // Isolate lowest set bit where the two unique numbers differ
        uint32_t diffBit = xorAll & (~xorAll + 1U);

        uint32_t groupA = 0;
        uint32_t groupB = 0;

        for (int num : nums) {
            uint32_t u = static_cast<uint32_t>(num);
            if ((u & diffBit) != 0U) {
                groupA ^= u;
            } else {
                groupB ^= u;
            }
        }

        return {static_cast<int>(groupA), static_cast<int>(groupB)};
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N)$ — two linear passes over nums.

**Space Complexity:** $O(1)$ auxiliary space.

## 6. Common Mistakes to Avoid

Applying unary - directly to a signed int when xorAll == INT_MIN: Undefined behavior in signed C++; compute ~xorAll + 1U on uint32_t instead.

## 7. Interview Follow-Ups & Q&A

**Q:** Does it matter which set bit of xorAll we pick to split into two buckets?

**A:** No—any bit where xorAll is 1 is guaranteed to be 1 in one of {a, b} and 0 in the other, which is all that is needed to separate a and b.
---
