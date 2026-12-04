---
title: K-Concatenation Maximum Sum
order: 1015
difficulty: Medium
leetcode: https://leetcode.com/problems/k-concatenation-maximum-sum/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, kadane, arrays]
subsection: "Dynamic Programming - Kadane and Subarray Optimization"
---

# LeetCode 1191 — K-Concatenation Maximum Sum

**LeetCode:** [K-Concatenation Maximum Sum](https://leetcode.com/problems/k-concatenation-maximum-sum/)

## Problem

Given an integer array `arr` and an integer `k`, modify the array by repeating it `k` times. Return the **maximum sub-array sum** in the modified array. Note that the length of the sub-array can be `0` and its sum in that case is `0`. As the answer can be very large, return the answer **modulo $10^9 + 7$**.

**Example:**
```text
Input:  arr = {1, -2, 1}, k = 5
Output: 2
Explanation: Two adjacent copies {1, -2, 1, 1, -2, 1} yield {1, 1} = 2; totalSum = 0 adds nothing for the remaining k - 2 copies.
```

---

## Optimal Approach: 2-Copy Kadane + Positive-Period Bulk Multiplier ($O(1)$ Space)

### 1. Core Intuition

Examine how an optimal subarray behaves across `k` concatenated copies of `arr` (with `totalSum = sum(arr)`):
1. **`k == 1`:** Standard single-copy Kadane (floored at `0` for empty subarray).
2. **`k >= 2`:** Any optimal subarray either stays within **2 adjacent copies** (`maxTwoCopies`, found by running Kadane on `2n` elements) or—**only when `totalSum > 0`**—bridges across all `k - 2` middle copies to collect `(k - 2) * totalSum` in addition to the best suffix+prefix spanning 2 copies:
   $$\text{ans} = \begin{cases} \text{maxTwoCopies} + (k - 2) \cdot \text{totalSum} & \text{if } k \ge 2 \text{ and } \text{totalSum} > 0 \\ \text{maxTwoCopies} & \text{if } k \ge 2 \text{ and } \text{totalSum} \le 0 \end{cases}$$

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

class Solution {
public:
    int kConcatenationMaxSum(vector<int>& arr, int k) {
        constexpr long long MOD = 1'000'000'007LL;
        int n = static_cast<int>(arr.size());

        auto kadaneCopies = [&](int copies) -> long long {
            long long cur = 0;
            long long best = 0; // empty subarray allowed (sum = 0)
            for (int i = 0; i < n * copies; ++i) {
                long long val = arr[i % n];
                cur = max(0LL, cur + val);
                best = max(best, cur);
            }
            return best;
        };

        if (k == 1) {
            return static_cast<int>(kadaneCopies(1) % MOD);
        }

        long long totalSum = accumulate(arr.begin(), arr.end(), 0LL);
        long long bestTwo = kadaneCopies(2);

        if (totalSum > 0) {
            bestTwo += totalSum * static_cast<long long>(k - 2);
        }

        return static_cast<int>(bestTwo % MOD);
    }
};
```

### 3. Detailed Dry Run

**Input:** `arr = {1, 2}`, `k = 3` (`n = 2`)

- `k = 3 >= 2`:
  - `totalSum = 1 + 2 = 3 > 0`.
  - `kadaneCopies(2)` over `{1, 2, 1, 2}` gives `bestTwo = 6`.
  - Add `totalSum * (3 - 2) = 3 * 1 = 3` $\rightarrow$ `6 + 3 = 9`.
- Returns `9 % 1000000007 = 9`.

**Final Output:** `9`

### 4. Why This Works

If `totalSum > 0`, the best subarray across 2 copies is guaranteed to wrap across the seam (`maxSuffix + maxPrefix >= totalSum`), so inserting `k - 2` full copies between that suffix and prefix increases the sum by exactly `(k - 2) * totalSum`; if `totalSum <= 0`, adding any middle copy never improves the sum, so 2 copies suffice.

### 5. Important Edge Cases & Follow-Ups

- **All negative elements (`arr = {-1, -2}, k = 7`):** `bestTwo` starts at `0` (empty subarray allowed), `totalSum = -3 <= 0`, returning `0`.
- **Modulo timing:** Never apply `% MOD` *before* comparing `max(best, cur)` or adding `(k - 2) * totalSum`, because modulo breaks inequality ordering! Perform all comparisons in 64-bit `long long` and take `% MOD` only at the final return.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Runs at most $2n$ iterations regardless of how large $k$ is ($k \le 10^5$). |
| **Space** | $O(1)$ | Indexes `arr[i % n]` directly without duplicating the vector in memory. |

> **Interview Pattern:** Periodic Array Reduction (`kadane(2 copies) + max(0LL, totalSum) * (k - 2)`). Always take `% MOD` *after* all `max` comparisons finish.
