---
title: Continuous Subarray Sum
order: 14
subsection: Prefix Sums and Remainders
difficulty: Medium
leetcode: https://leetcode.com/problems/continuous-subarray-sum/
tags: [dsa, cpp, hashing, prefix-sum, modular-arithmetic]
---

# LeetCode 523 — Continuous Subarray Sum

**LeetCode:** [Continuous Subarray Sum](https://leetcode.com/problems/continuous-subarray-sum/)

## Problem

Given an integer array `nums` and an integer `k`, return `true` if `nums` has a **good subarray**—a contiguous subarray of **length at least 2** whose elements sum up to a multiple of `k` (`0` is always a multiple of `k`), or `false` otherwise.

**Example:**
```text
Input:  nums = {23, 2, 4, 6, 7}, k = 6
Output: true
Explanation: Subarray {2, 4} has length 2 and sum 6, which is a multiple of 6.
```

---

## Optimal Approach: Prefix Remainder Earliest-Index Hash Map

### 1. Core Intuition

By modular arithmetic, a subarray `nums[j + 1 .. i]` has sum divisible by `k` if and only if:
$$(P[i] - P[j]) \equiv 0 \pmod k \iff P[i] \bmod k = P[j] \bmod k$$

To ensure the subarray length `i - j >= 2`:
1. Store only the **earliest index** where each remainder first appeared (`unordered_map<int, int> firstRemIdx`).
2. Seed `firstRemIdx[0] = -1` so a prefix ending at index `i >= 1` with `P[i] % k == 0` yields length `i - (-1) >= 2`.
3. When `rem` is already present at `prevIdx`, check `i - prevIdx >= 2`; do **not** overwrite `firstRemIdx[rem]`, because keeping the earliest index maximizes subarray length!

### 2. Optimal C++ Solution

```cpp
#include <unordered_map>
#include <vector>
using namespace std;

class Solution {
public:
    bool checkSubarraySum(vector<int>& nums, int k) {
        unordered_map<int, int> firstRemIdx;
        firstRemIdx.reserve(nums.size() + 1);
        firstRemIdx[0] = -1;

        long long prefixSum = 0;

        for (int i = 0; i < static_cast<int>(nums.size()); ++i) {
            prefixSum += nums[i];
            int rem = static_cast<int>(prefixSum % k);

            auto it = firstRemIdx.find(rem);
            if (it != firstRemIdx.end()) {
                if (i - it->second >= 2) {
                    return true;
                }
            } else {
                firstRemIdx[rem] = i;
            }
        }

        return false;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {23, 2, 4, 6, 7}`, `k = 6`  
**Initially:** `firstRemIdx = {0: -1}`, `prefixSum = 0`

- **`i = 0` (`23`):** `prefixSum = 23`, `rem = 23 % 6 = 5` (miss) $\rightarrow$ `firstRemIdx[5] = 0`.
- **`i = 1` (`2`):** `prefixSum = 25`, `rem = 25 % 6 = 1` (miss) $\rightarrow$ `firstRemIdx[1] = 1`.
- **`i = 2` (`4`):** `prefixSum = 29`, `rem = 29 % 6 = 5` (hit at `0`!):
  - Length `2 - 0 = 2 >= 2` $\rightarrow$ immediately return `true`.

### 4. Why This Works

By the Pigeonhole Principle, at most `k` distinct remainders exist in `[0, k - 1]`. Retaining only the first occurrence of each remainder checks the widest possible subarray for every matching remainder pair.

### 5. Important Edge Cases

- **Two consecutive zeroes (`{0, 0}`, any `k`):** `i = 0` sees `rem = 0` (`0 - (-1) = 1 < 2`, keeps `-1`); `i = 1` sees `rem = 0` (`1 - (-1) = 2 >= 2`, returns `true`).
- **Single element divisible by `k` (`{6}`, `k = 6`):** `i = 0` gives `0 - (-1) = 1 < 2`, returns `false`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass with $O(1)$ average hash map operations. |
| **Space** | $O(\min(n, k))$ | At most `k` distinct remainders modulo `k` can be stored. |

> **Interview Pattern:** Prefix Modulo Earliest-Index Map (`mp[prefix % k] = first_idx`). Whenever a problem asks for a subarray of length $\ge L$ divisible by `k`, store the **first** occurrence of each remainder and verify `i - firstIdx[rem] >= L`.
