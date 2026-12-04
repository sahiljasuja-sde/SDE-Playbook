---
title: Maximum Subarray
order: 1009
difficulty: Medium
leetcode: https://leetcode.com/problems/maximum-subarray/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, kadane, arrays]
subsection: "Dynamic Programming - Kadane and Subarray Optimization"
---

# LeetCode 53 — Maximum Subarray

**LeetCode:** [Maximum Subarray](https://leetcode.com/problems/maximum-subarray/)

## Problem

Given an integer array `nums`, find the subarray with the **largest sum**, and return *its sum*.

**Example:**
```text
Input:  nums = {-2, 1, -3, 4, -1, 2, 1, -5, 4}
Output: 6
Explanation: The contiguous subarray {4, -1, 2, 1} achieves the maximum sum 6.
```

---

## Optimal Approach: Kadane's Running-Max DP ($O(1)$ Space)

### 1. Core Intuition

Let `curr` represent the maximum sum of any non-empty subarray **ending at index `i`**. At index `i`, we either extend the best subarray ending at `i - 1` (`curr + nums[i]`) or abandon a negative prefix and start a fresh subarray at `nums[i]`:
$$\text{curr} = \max(\text{nums}[i],\; \text{curr} + \text{nums}[i]), \quad \text{maxSoFar} = \max(\text{maxSoFar},\; \text{curr})$$

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int maxSubArray(vector<int>& nums) {
        int maxSoFar = nums[0];
        int curr = nums[0];

        for (size_t i = 1; i < nums.size(); ++i) {
            curr = max(nums[i], curr + nums[i]);
            maxSoFar = max(maxSoFar, curr);
        }

        return maxSoFar;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {-2, 1, -3, 4, -1, 2, 1, -5, 4}`

- Init: `curr = -2, maxSoFar = -2`.
- `i = 1 (1)`: `curr = max(1, -1) = 1`, `maxSoFar = 1`.
- `i = 2 (-3)`: `curr = max(-3, -2) = -2`, `maxSoFar = 1`.
- `i = 3 (4)`: `curr = max(4, 2) = 4`, `maxSoFar = 4`.
- `i = 4 (-1)`: `curr = max(-1, 3) = 3`, `maxSoFar = 4`.
- `i = 5 (2)`: `curr = max(2, 5) = 5`, `maxSoFar = 5`.
- `i = 6 (1)`: `curr = max(1, 6) = 6`, `maxSoFar = 6`.
- `i = 7 (-5)`: `curr = max(-5, 1) = 1`, `maxSoFar = 6`.
- `i = 8 (4)`: `curr = max(4, 5) = 5`, `maxSoFar = 6`.

**Final Output:** `6`

### 4. Why This Works

Whenever `curr < 0`, attaching that prefix to `nums[i]` strictly reduces the sum compared to starting at `nums[i]` alone, so resetting `curr = nums[i]` never discards a globally optimal subarray.

### 5. Important Edge Cases & Follow-Ups

- **All-negative array (`nums = {-8, -3, -6}`):** Initializing `curr = maxSoFar = nums[0]` (never `0`) returns `-3` rather than an invalid empty subarray sum `0`.
- **Follow-up — Return start and end indices:** Track `tempStart` whenever `nums[i] > curr + nums[i]`, and record `[bestStart, bestEnd] = [tempStart, i]` whenever `curr > maxSoFar`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass across `nums`. |
| **Space** | $O(1)$ | Compresses 1D `dp[i]` into two scalar variables (`curr`, `maxSoFar`). |

> **Interview Pattern:** Canonical Kadane's Subarray Reset (`curr = max(nums[i], curr + nums[i])`). Base template for all contiguous subarray optimization problems.
