---
title: Subarray Sums Divisible by K
order: 15
subsection: Prefix Sums and Remainders
difficulty: Medium
leetcode: https://leetcode.com/problems/subarray-sums-divisible-by-k/
tags: [dsa, cpp, hashing, prefix-sum, modular-arithmetic]
---

# LeetCode 974 — Subarray Sums Divisible by K

**LeetCode:** [Subarray Sums Divisible by K](https://leetcode.com/problems/subarray-sums-divisible-by-k/)

## Problem

Given an integer array `nums` (which **may contain negative numbers**) and an integer `k`, return the number of non-empty contiguous subarrays that have a sum divisible by `k`.

**Example:**
```text
Input:  nums = {4, 5, 0, -2, -3, 1}, k = 5
Output: 7
Explanation: There are 7 subarrays with a sum divisible by 5:
{4, 5, 0, -2, -3, 1}, {5}, {5, 0}, {5, 0, -2, -3}, {0}, {0, -2, -3}, {-2, -3}.
```

---

## Optimal Approach: Normalized Prefix Remainder Frequency Table

### 1. Core Intuition

Two prefix sums $P[i]$ and $P[j]$ produce a subarray sum $P[i] - P[j]$ divisible by `k` if and only if they share the **same non-negative remainder modulo `k`**.

**Crucial C++ pitfall:** In C++, `-7 % 5` evaluates to `-2`, whereas `3 % 5` evaluates to `+3`, even though `-7` and `3` are congruent modulo `5` (`3 - (-7) = 10` is divisible by `5`!). Always normalize negative remainders into `[0, k - 1]`:
$$\text{rem} = ((P[i] \bmod k) + k) \bmod k$$

Because $0 \le \text{rem} < k$, a direct-addressed `vector<int> remFreq(k, 0)` (seeded with `remFreq[0] = 1`) tracks remainder counts in $O(1)$ worst-case time.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int subarraysDivByK(vector<int>& nums, int k) {
        vector<int> remFreq(k, 0);
        remFreq[0] = 1;  // Empty prefix has remainder 0

        int prefixSum = 0;
        int count = 0;

        for (int x : nums) {
            prefixSum += x;
            int rem = ((prefixSum % k) + k) % k;

            count += remFreq[rem];
            ++remFreq[rem];
        }

        return count;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {4, 5, 0, -2, -3, 1}`, `k = 5`  
**Initially:** `remFreq = {1, 0, 0, 0, 0}`, `prefixSum = 0`, `count = 0`

- **`x = 4`:** `prefixSum = 4`, `rem = 4` $\rightarrow$ `count += 0`, `remFreq[4] = 1`.
- **`x = 5`:** `prefixSum = 9`, `rem = 4` $\rightarrow$ `count += 1` (`1`), `remFreq[4] = 2`.
- **`x = 0`:** `prefixSum = 9`, `rem = 4` $\rightarrow$ `count += 2` (`3`), `remFreq[4] = 3`.
- **`x = -2`:** `prefixSum = 7`, `rem = 2` $\rightarrow$ `count += 0`, `remFreq[2] = 1`.
- **`x = -3`:** `prefixSum = 4`, `rem = 4` $\rightarrow$ `count += 3` (`6`), `remFreq[4] = 4`.
- **`x = 1`:** `prefixSum = 5`, `rem = 0` $\rightarrow$ `count += 1` (`7`), `remFreq[0] = 2`.

**Final Output:** `7`

### 4. Why This Works

If a remainder `r` appears `c` times among `P[-1], P[0], ..., P[n-1]`, any pair of those `c` prefixes forms a valid subarray divisible by `k`, contributing $\binom{c}{2} = \sum_{t=0}^{c-1} t$ subarrays—computed incrementally by `count += remFreq[rem]++`.

### 5. Important Edge Cases

- **All negative numbers:** `nums = {-1, -2, -3}, k = 3` $\rightarrow$ `((prefixSum % 3) + 3) % 3` maps `-1 -> 2`, `-3 -> 0`, `-6 -> 0`, accurately returning `3`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n + k)$ | $O(k)$ to initialize `remFreq` plus $O(n)$ single pass over `nums`. |
| **Space** | $O(k)$ | Flat frequency table of size `k` (`k <= 10^4`). |

> **Interview Pattern:** Negative-Safe Modulo Normalization (`((sum % k) + k) % k`). Whenever modular arithmetic meets negative array values in C++, normalize remainders into `[0, k - 1]` before indexing a frequency table.
