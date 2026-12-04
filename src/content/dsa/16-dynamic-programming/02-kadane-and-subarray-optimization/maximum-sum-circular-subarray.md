---
title: Maximum Sum Circular Subarray
order: 1011
difficulty: Medium
leetcode: https://leetcode.com/problems/maximum-sum-circular-subarray/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, kadane, arrays]
subsection: "Dynamic Programming - Kadane and Subarray Optimization"
---

# LeetCode 918 — Maximum Sum Circular Subarray

**LeetCode:** [Maximum Sum Circular Subarray](https://leetcode.com/problems/maximum-sum-circular-subarray/)

## Problem

Given a **circular integer array** `nums` of length `n`, return *the maximum possible sum of a non-empty **subarray** of `nums`*. A circular array means the end of the array connects to the beginning of the array, and a subarray may only include each element of the fixed buffer `nums` at most once.

**Example:**
```text
Input:  nums = {5, -3, 5}
Output: 10
Explanation: Wrapping around indices {2, 0} yields subarray {5, 5} with sum 10 = totalSum (7) - minSubarray (-3).
```

---

## Optimal Approach: Complementary Min-Subarray Dual Kadane ($O(1)$ Space)

### 1. Core Intuition

Any non-empty circular subarray belongs to one of two exhaustive cases:
1. **Case 1 — Non-wrapping (strictly interior):** Lies completely inside `0 .. n - 1`, found directly by standard **maximum Kadane** (`maxKadane`).
2. **Case 2 — Wrapping (prefix + suffix):** Consists of a non-empty prefix `0 .. i` and a non-empty suffix `j .. n - 1`. Maximizing `prefix + suffix` is mathematically equivalent to **minimizing the complementary interior subarray `i + 1 .. j - 1`** (`minKadane`):
   $$\max(\text{wrapSum}) = \text{totalSum} - \text{minKadane}$$

**All-Negative Guard:** If every element in `nums` is negative (`maxKadane < 0`), then `minKadane == totalSum` (meaning the complement would be empty!). In that case, return `maxKadane` directly; otherwise return `max(maxKadane, totalSum - minKadane)`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int maxSubarraySumCircular(vector<int>& nums) {
        int totalSum = 0;
        int curMax = 0;
        int maxKadane = nums[0];
        int curMin = 0;
        int minKadane = nums[0];

        for (int x : nums) {
            totalSum += x;

            curMax = max(x, curMax + x);
            maxKadane = max(maxKadane, curMax);

            curMin = min(x, curMin + x);
            minKadane = min(minKadane, curMin);
        }

        if (maxKadane < 0) {
            return maxKadane;
        }

        return max(maxKadane, totalSum - minKadane);
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {5, -3, 5}`

- `x = 5`: `totalSum = 5`, `curMax = 5, maxKadane = 5`, `curMin = 5, minKadane = 5`.
- `x = -3`: `totalSum = 2`, `curMax = 2, maxKadane = 5`, `curMin = -3, minKadane = -3`.
- `x = 5`: `totalSum = 7`, `curMax = 7, maxKadane = 7`, `curMin = 2, minKadane = -3`.
- `maxKadane = 7 >= 0` $\rightarrow$ returns `max(7, 7 - (-3)) = max(7, 10) = 10`.

**Final Output:** `10`

### 4. Why This Works

Because `maxKadane >= 0` guarantees at least one non-negative element exists, `minKadane` can never consume all `n` elements when `totalSum > minKadane`, ensuring `totalSum - minKadane` represents a strictly non-empty circular subarray.

### 5. Important Edge Cases & Follow-Ups

- **All negative elements (`nums = {-3, -2, -3}`):** `totalSum = -8, maxKadane = -2, minKadane = -8`. Without `if (maxKadane < 0) return maxKadane;`, `totalSum - minKadane` would erroneously return `0`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Computes `totalSum`, `maxKadane`, and `minKadane` in one pass. |
| **Space** | $O(1)$ | Tracks only five scalar integers. |

> **Interview Pattern:** Circular Wrap via Complement Minimization (`max(maxKadane, totalSum - minKadane)` with `maxKadane < 0` guard).
