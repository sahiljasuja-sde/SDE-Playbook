---
title: Maximum Product Subarray
order: 1010
difficulty: Medium
leetcode: https://leetcode.com/problems/maximum-product-subarray/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, kadane, arrays]
subsection: "Dynamic Programming - Kadane and Subarray Optimization"
---

# LeetCode 152 — Maximum Product Subarray

**LeetCode:** [Maximum Product Subarray](https://leetcode.com/problems/maximum-product-subarray/)

## Problem

Given an integer array `nums`, find a subarray that has the **largest product**, and return *the product*. The test cases are generated so that the answer will fit in a **32-bit** integer.

**Example:**
```text
Input:  nums = {2, 3, -2, 4}
Output: 6
Explanation: Subarray {2, 3} has the largest product 6.
```

---

## Optimal Approach: Dual Min/Max Running Product DP ($O(1)$ Space)

### 1. Core Intuition

Unlike addition, multiplication is **not monotonic** when negative numbers appear: multiplying a large-magnitude **negative** product (`curMin`) by a negative number flips it into the new **maximum** product (`curMax`). Therefore, track **both** `curMax` and `curMin` ending at index `i`:
- When `nums[i] < 0`, swap `curMax` and `curMin` before multiplying, or evaluate `max/min` over `{x, prevMax * x, prevMin * x}`:
  $$\text{curMax} = \max(x,\; \text{prevMax} \cdot x,\; \text{prevMin} \cdot x), \quad \text{curMin} = \min(x,\; \text{prevMax} \cdot x,\; \text{prevMin} \cdot x)$$

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int maxProduct(vector<int>& nums) {
        double curMax = nums[0];
        double curMin = nums[0];
        double ans = nums[0];

        for (size_t i = 1; i < nums.size(); ++i) {
            double x = nums[i];
            if (x < 0) {
                swap(curMax, curMin);
            }
            curMax = max(x, curMax * x);
            curMin = min(x, curMin * x);
            ans = max(ans, curMax);
        }

        return static_cast<int>(ans);
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {-2, 3, -4}`

- Init: `curMax = -2, curMin = -2, ans = -2`.
- `i = 1 (x = 3 >= 0)`:
  - `curMax = max(3, -6) = 3`
  - `curMin = min(3, -6) = -6`
  - `ans = max(-2, 3) = 3`.
- `i = 2 (x = -4 < 0)`:
  - `swap(curMax, curMin)` $\rightarrow$ `curMax = -6, curMin = 3`.
  - `curMax = max(-4, (-6) * (-4)) = 24`.
  - `curMin = min(-4, 3 * (-4)) = -12`.
  - `ans = max(3, 24) = 24`.

**Final Output:** `24`

### 4. Why This Works

Zeroes naturally reset `curMax = curMin = 0` (and the subsequent element resets `max(x, 0)`), while tracking both extreme signs preserves the parity flip across pairs of negative elements.

### 5. Important Edge Cases & Follow-Ups

- **Intermediate magnitude overflow before hitting `0`:** Some test cases contain long runs of `10`s terminated by `0` whose intermediate product exceeds `INT_MAX` and `INT64_MAX` even though the final answer fits in `int`. Using `double` avoids signed integer overflow undefined behavior cleanly.
- **Zero elements (`nums = {-2, 0, -1}`):** At `0`, `curMax = curMin = 0`, `ans = 0`; at `-1`, `curMax = -1`, returning `0`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass over `nums`. |
| **Space** | $O(1)$ | Maintains only three scalar state variables (`curMax`, `curMin`, `ans`). |

> **Interview Pattern:** Dual-Bound Sign-Flip DP (`swap(curMax, curMin)` when `x < 0`). Standard extension of Kadane's algorithm whenever sign inversions reverse optimality.
