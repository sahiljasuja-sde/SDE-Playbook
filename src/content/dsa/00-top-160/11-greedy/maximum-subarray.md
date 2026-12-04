---
title: Maximum Subarray
order: 123
subsection: "Greedy"
difficulty: Medium
leetcode: https://leetcode.com/problems/maximum-subarray/
tags: [dsa, cpp, faang-160, greedy, dynamic-programming, arrays]
---

# LeetCode 53 — Maximum Subarray

**LeetCode:** [Maximum Subarray](https://leetcode.com/problems/maximum-subarray/)

## Problem

Given an integer array `nums`, find the contiguous non-empty subarray which has the **largest sum** and return its sum.

**Example:**
```text
Input:  nums = {-2, 1, -3, 4, -1, 2, 1, -5, 4}
Output: 6
Explanation: The subarray {4, -1, 2, 1} has the largest sum 6.
```

---

## Optimal Approach: Kadane's Prefix-Reset Greedy Algorithm ($O(1)$ Space)

### 1. Core Intuition

A negative running prefix sum can only **decrease** the sum of any subsequent subarray attached to it. Therefore, at each index `i`, make a greedy local decision: either extend the previous subarray (`curSum + nums[i]`) or discard the negative prefix and start fresh at `nums[i]`:
$$\text{curSum} = \max(\text{nums}[i],\; \text{curSum} + \text{nums}[i]), \quad \text{maxSum} = \max(\text{maxSum},\; \text{curSum})$$

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int maxSubArray(vector<int>& nums) {
        int curSum = nums[0];
        int maxSum = nums[0];

        for (size_t i = 1; i < nums.size(); ++i) {
            curSum = max(nums[i], curSum + nums[i]);
            maxSum = max(maxSum, curSum);
        }

        return maxSum;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {-2, 1, -3, 4, -1, 2, 1, -5, 4}`

- Init: `curSum = -2, maxSum = -2`.
- `i = 1 (1)`: `curSum = max(1, -1) = 1`, `maxSum = 1`.
- `i = 2 (-3)`: `curSum = max(-3, -2) = -2`, `maxSum = 1`.
- `i = 3 (4)`: `curSum = max(4, 2) = 4`, `maxSum = 4`.
- `i = 4 (-1)`: `curSum = max(-1, 3) = 3`, `maxSum = 4`.
- `i = 5 (2)`: `curSum = max(2, 5) = 5`, `maxSum = 5`.
- `i = 6 (1)`: `curSum = max(1, 6) = 6`, `maxSum = 6`.
- `i = 7 (-5)`: `curSum = max(-5, 1) = 1`, `maxSum = 6`.
- `i = 8 (4)`: `curSum = max(4, 5) = 5`, `maxSum = 6`.

**Final Output:** `6`

### 4. Why This Works

Any subarray `nums[l .. r]` whose prefix `nums[l .. k]` (`k < r`) has a negative sum is strictly dominated by `nums[k + 1 .. r]`, so resetting `curSum` whenever `curSum < 0` never discards an optimal subarray.

### 5. Important Edge Cases & Follow-Ups

- **All negative integers (`nums = {-5, -2, -8}`):** Initializing both `curSum` and `maxSum` to `nums[0]` (never `0`) ensures `-2` is returned instead of `0`.
- **Follow-up — Maximum Sum Circular Subarray (LC 918):** Answer is `max(maxNormalSubarray, totalSum - minSubarray)` (guarding the all-negative edge case where `totalSum == minSubarray`).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass over `nums`. |
| **Space** | $O(1)$ | Tracks only two scalar integers (`curSum` and `maxSum`). |

> **Interview Pattern:** Kadane's Negative-Prefix Drop (`curSum = max(nums[i], curSum + nums[i])`). Always initialize `curSum = maxSum = nums[0]` to handle all-negative arrays safely.
