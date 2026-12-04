---
title: Maximum Subarray
order: 11
subsection: "Arrays & Hashing"
difficulty: Medium
leetcode: https://leetcode.com/problems/maximum-subarray/
tags: [dsa, cpp, faang-160, arrays, dynamic-programming, greedy]
---

# LeetCode 53 — Maximum Subarray

**LeetCode:** [Maximum Subarray](https://leetcode.com/problems/maximum-subarray/)

## Problem

Given an integer array `nums`, find the contiguous subarray (containing at least one number) which has the **largest sum** and return its sum.

**Example:**
```text
Input:  nums = {-2, 1, -3, 4, -1, 2, 1, -5, 4}
Output: 6
Explanation: Subarray {4, -1, 2, 1} achieves the maximum sum of 6.
```

---

## Optimal Approach: Kadane's Algorithm

### 1. Core Intuition

At index `i`, any optimal subarray ending at `i` either extends the best subarray ending at `i - 1` or starts fresh at `nums[i]`:
$$\text{currMax} = \max(\text{nums}[i],\; \text{currMax} + \text{nums}[i])$$
$$\text{globalMax} = \max(\text{globalMax},\; \text{currMax})$$

Whenever `currMax` drops below `0`, carrying it forward can only decrease future sums, so restarting at `nums[i]` is strictly optimal.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int maxSubArray(vector<int>& nums) {
        int currMax = nums[0];
        int globalMax = nums[0];

        for (size_t i = 1; i < nums.size(); ++i) {
            currMax = max(nums[i], currMax + nums[i]);
            globalMax = max(globalMax, currMax);
        }

        return globalMax;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {-2, 1, -3, 4, -1, 2, 1, -5, 4}`

- Start: `currMax = -2, globalMax = -2`.
- `1`: `currMax = max(1, -1) = 1`, `globalMax = 1`.
- `-3`: `currMax = -2`, `globalMax = 1`.
- `4`: `currMax = max(4, 2) = 4`, `globalMax = 4`.
- `-1 -> 2 -> 1`: `currMax` progresses `3 -> 5 -> 6`, `globalMax = 6`.
- `-5 -> 4`: `currMax` progresses `1 -> 5`, `globalMax` stays `6`.

**Final Output:** `6`

### 4. Why This Works

Seeding both `currMax` and `globalMax` with `nums[0]` enforces the non-empty subarray requirement even when all elements are negative.

### 5. Important Edge Cases & Follow-Ups

- **All negative numbers (`{-5, -2, -9}`):** Returns `-2` (never `0`).
- **Follow-up — Return `[start, end]` indices:** Track `tempStart` whenever `nums[i] > currMax + nums[i]`, and commit `[bestStart, bestEnd] = [tempStart, i]` whenever `currMax > globalMax`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass over `nums`. |
| **Space** | $O(1)$ | Uses only two scalar state variables. |

> **Interview Pattern:** Kadane's Local-vs-Global State (`curr = max(x, curr + x)`). Seed with `nums[0]` instead of `0` whenever non-empty subarrays are required.
