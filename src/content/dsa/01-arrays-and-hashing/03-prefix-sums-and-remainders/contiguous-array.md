---
title: Contiguous Array
order: 16
subsection: Prefix Sums and Remainders
difficulty: Medium
leetcode: https://leetcode.com/problems/contiguous-array/
tags: [dsa, cpp, hashing, prefix-sum, hash-map]
---

# LeetCode 525 — Contiguous Array

**LeetCode:** [Contiguous Array](https://leetcode.com/problems/contiguous-array/)

## Problem

Given a binary array `nums`, return the **maximum length** of a contiguous subarray with an **equal number of `0`s and `1`s**.

**Example:**
```text
Input:  nums = {0, 1, 0}
Output: 2
Explanation: {0, 1} (indices 0..1) and {1, 0} (indices 1..2) both have one 0 and one 1 (length 2).
```

---

## Optimal Approach: Map `0 -> -1` + Earliest Prefix Balance Hash Map

### 1. Core Intuition

Transform `0` into `-1` and keep `1` as `+1`. Under this mapping, a subarray has an equal number of `0`s and `1`s **if and only if its sum equals `0`**!

Track the running balance `balance` (`+1` for `1`, `-1` for `0`) and store the **earliest index** where each `balance` occurred in `firstBalanceIdx`:
- Seed `firstBalanceIdx[0] = -1`.
- Whenever `balance` is seen again at index `i`, the subarray `(firstBalanceIdx[balance] .. i]` has net change `0` (equal `0`s and `1`s), so update `maxLen = max(maxLen, i - firstBalanceIdx[balance])`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

class Solution {
public:
    int findMaxLength(vector<int>& nums) {
        unordered_map<int, int> firstBalanceIdx;
        firstBalanceIdx.reserve(nums.size() + 1);
        firstBalanceIdx[0] = -1;

        int balance = 0;
        int maxLen = 0;

        for (int i = 0; i < static_cast<int>(nums.size()); ++i) {
            balance += (nums[i] == 1) ? 1 : -1;

            auto it = firstBalanceIdx.find(balance);
            if (it != firstBalanceIdx.end()) {
                maxLen = max(maxLen, i - it->second);
            } else {
                firstBalanceIdx[balance] = i;
            }
        }

        return maxLen;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {0, 1, 0, 0, 1, 1}`  
**Initially:** `firstBalanceIdx = {0: -1}`, `balance = 0`, `maxLen = 0`

- **`i = 0` (`0`):** `balance = -1` (miss) $\rightarrow$ `firstBalanceIdx[-1] = 0`.
- **`i = 1` (`1`):** `balance = 0` (hit at `-1`) $\rightarrow$ `maxLen = max(0, 1 - (-1)) = 2`.
- **`i = 2` (`0`):** `balance = -1` (hit at `0`) $\rightarrow$ `maxLen = max(2, 2 - 0) = 2`.
- **`i = 3` (`0`):** `balance = -2` (miss) $\rightarrow$ `firstBalanceIdx[-2] = 3`.
- **`i = 4` (`1`):** `balance = -1` (hit at `0`) $\rightarrow$ `maxLen = max(2, 4 - 0) = 4`.
- **`i = 5` (`1`):** `balance = 0` (hit at `-1`) $\rightarrow$ `maxLen = max(4, 5 - (-1)) = 6`.

**Final Output:** `6`

### 4. Why This Works

Equal counts of two symbols `A` and `B` always map to `sum == 0` when `A = +1` and `B = -1`. Recording only the first index of each prefix sum maximizes `i - firstIdx[balance]`.

### 5. Important Edge Cases

- **All `0`s or all `1`s:** `balance` changes monotonically (`-1, -2, -3, ...`), never repeating, returning `0`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass with $O(1)$ average hash map operations. |
| **Space** | $O(n)$ | `balance` takes values in `[-n, n]`, storing at most `n + 1` entries. |

> **Interview Pattern:** Binary Symbol Balance (`0 -> -1, 1 -> +1`). Any equal-count problem between two states reduces to finding the longest zero-sum subarray via an earliest-index prefix map.
