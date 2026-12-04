---
title: Missing Number
order: 155
subsection: "Bit Manipulation"
difficulty: Easy
leetcode: https://leetcode.com/problems/missing-number/
tags: [dsa, cpp, faang-160, bit-manipulation, arrays, math]
---

# LeetCode 268 — Missing Number

**LeetCode:** [Missing Number](https://leetcode.com/problems/missing-number/)

## Problem

Given an array `nums` containing `n` distinct numbers in the range `[0, n]`, return the **only number in the range that is missing** from the array.

**Example:**
```text
Input:  nums = {3, 0, 1}
Output: 2
Explanation: XORing all indices {0, 1, 2, 3} with all values {3, 0, 1} cancels every present number, leaving 2.
```

---

## Optimal Approach: Index-Value XOR Cancellation ($O(1)$ Space, Overflow-Free)

### 1. Core Intuition

Combine the `n` array values `nums[0 .. n - 1]` with the `n + 1` complete range integers `0 .. n`. Every present integer appears **twice** (once as a range index and once inside `nums`), while the single missing number appears **once** (only in the range `0 .. n`):
1. Seed `int missing = n` (the upper endpoint of `[0, n]`).
2. For each index `i` from `0` to `n - 1`, XOR both the index and the element: `missing ^= i ^ nums[i]`.
3. Return `missing`.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int missingNumber(vector<int>& nums) {
        int n = static_cast<int>(nums.size());
        int missing = n;

        for (int i = 0; i < n; ++i) {
            missing ^= i ^ nums[i];
        }

        return missing;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {9, 6, 4, 2, 3, 5, 7, 0, 1}` (`n = 9`)

- Init: `missing = 9`.
- `i = 0..8`: XORs `0..8` and `{9, 6, 4, 2, 3, 5, 7, 0, 1}`.
- Duplicate pairs `{0, 1, 2, 3, 4, 5, 6, 7, 9}` cancel to `0`.
- Unpaired value `8` remains in `missing`.

**Final Output:** `8`

### 4. Why This Works

Unlike the arithmetic Gauss formula `n * (n + 1) / 2 - sum(nums)`, XOR stays strictly bounded within `[0, 2n]` and never overflows signed 32-bit integers even for massive arrays.

### 5. Important Edge Cases & Follow-Ups

- **`n` itself is missing (`nums = {0, 1, 2}`):** Indices `0, 1, 2` cancel `nums[0..2]`, leaving initial `missing = 3`.
- **`0` is missing (`nums = {1, 2, 3}`):** `3` cancels `nums[2]`, `1` and `2` cancel `nums[0..1]`, leaving `0`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass over `nums`. |
| **Space** | $O(1)$ | Tracks only a single integer `missing`. |

> **Interview Pattern:** Index-Value XOR Pairing (`missing = n; missing ^= i ^ nums[i];`). Overflow-safe alternative to Gauss summation.
