---
title: Maximum Product Subarray
order: 111
subsection: "Dynamic Programming"
difficulty: Medium
leetcode: https://leetcode.com/problems/maximum-product-subarray/
tags: [dsa, cpp, faang-160, dynamic-programming, arrays]
---

# LeetCode 152 — Maximum Product Subarray

**LeetCode:** [Maximum Product Subarray](https://leetcode.com/problems/maximum-product-subarray/)

## Problem

Given an integer array `nums`, find a contiguous non-empty subarray within the array that has the **largest product**, and return the product.

**Example:**
```text
Input:  nums = {2, 3, -2, 4}
Output: 6
Explanation: Subarray {2, 3} produces the largest product 6.
```

---

## Optimal Approach: Dual-Extrema (`curMax` + `curMin`) Subarray Product DP

### 1. Core Intuition

Unlike Kadane's Maximum Subarray Sum (LC 53), multiplying a **large-magnitude negative product** by a negative `nums[i]` immediately flips it into the **largest positive product**! Therefore, track **both** the maximum product (`curMax`) and minimum product (`curMin`) ending at index `i`:
1. Initialize `curMax = curMin = best = nums[0]`.
2. For each `i` from `1` to `n - 1`:
   - If `nums[i] < 0`, swap `curMax` and `curMin` (since multiplying by a negative reverses order!).
   - Update:
     - `curMax = max(nums[i], curMax * nums[i])`
     - `curMin = min(nums[i], curMin * nums[i])`
   - Update `best = max(best, curMax)`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

class Solution {
public:
    int maxProduct(vector<int>& nums) {
        int curMax = nums[0];
        int curMin = nums[0];
        int best = nums[0];

        for (size_t i = 1; i < nums.size(); ++i) {
            int val = nums[i];
            if (val < 0) {
                swap(curMax, curMin);
            }

            curMax = max(val, curMax * val);
            curMin = min(val, curMin * val);
            best = max(best, curMax);
        }

        return best;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {-2, 3, -4}`

- Init: `curMax = -2, curMin = -2, best = -2`.
- `i = 1 (val = 3 >= 0)`:
  - `curMax = max(3, -2 * 3) = 3`
  - `curMin = min(3, -2 * 3) = -6`
  - `best = max(-2, 3) = 3`.
- `i = 2 (val = -4 < 0)`:
  - `swap(curMax, curMin)` $\rightarrow$ `curMax = -6, curMin = 3`.
  - `curMax = max(-4, -6 * -4) = 24`
  - `curMin = min(-4, 3 * -4) = -12`
  - `best = max(3, 24) = 24`.

**Final Output:** `24`

### 4. Why This Works

Zeroes naturally reset `curMax` and `curMin` via `max(val, curMax * val)` and `min(val, curMin * val)`, while swapping on negative `val` keeps `curMax` and `curMin` synchronized without temporary copies.

### 5. Important Edge Cases & Follow-Ups

- **Zeroes splitting negative numbers (`nums = {-2, 0, -1}`):** At `0`, `curMax = curMin = 0`; at `-1`, `curMax = -1`, leaving `best = 0`.
- **Single negative element (`nums = {-3}`):** Initialized with `nums[0]`, returning `-3`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass over `nums`. |
| **Space** | $O(1)$ | Tracks only three scalar integers (`curMax`, `curMin`, `best`). |

> **Interview Pattern:** Dual-Extrema Kadane's DP (`if (val < 0) swap(curMax, curMin);`). Essential whenever sign inversion turns a minimum state into a maximum state.
