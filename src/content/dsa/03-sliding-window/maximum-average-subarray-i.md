---
title: Maximum Average Subarray I
order: 1
subsection: Sliding Window
difficulty: Easy
tags: [dsa, cpp, sliding-window, array]
---

# LeetCode 643 — Maximum Average Subarray I

**LeetCode:** [#643 Maximum Average Subarray I](https://leetcode.com/problems/maximum-average-subarray-i/) · Easy

## Problem

You are given an integer array `nums` consisting of `n` elements, and an integer `k`. Find a contiguous subarray whose length is equal to `k` that has the maximum average value and return this value.

**Example:**
```text
Input:  nums = {1, 12, -5, -6, 50, 3}, k = 4
Output: 12.75
Explanation: Maximum average is (12 - 5 - 6 + 50) / 4 = 51 / 4 = 12.75.
```

---

## Optimal Approach: Fixed-Size Sliding Window

### 1. Core Intuition

Recomputing the sum of every $k$-length subarray from scratch takes $O(n \cdot k)$ time. Because `k` is constant, maximizing the average $\frac{\text{sum}}{k}$ is identical to maximizing the window sum.

When a fixed-size window slides one step right from `[i - k, i - 1]` to `[i - k + 1, i]`, $k - 1$ elements stay shared between both windows—only two elements change:
$$\text{windowSum}_{\text{new}} = \text{windowSum}_{\text{old}} + nums[i] - nums[i - k]$$

This updates the sum in $O(1)$ time per step.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    double findMaxAverage(vector<int>& nums, int k) {
        long long windowSum = 0;

        // Build the initial window of size k
        for (int i = 0; i < k; ++i) {
            windowSum += nums[i];
        }

        long long maxSum = windowSum;

        // Slide the window from index k to n - 1
        for (int i = k; i < static_cast<int>(nums.size()); ++i) {
            windowSum += nums[i] - nums[i - k];
            maxSum = max(maxSum, windowSum);
        }

        return static_cast<double>(maxSum) / k;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 12, -5, -6, 50, 3}`, `k = 4`

- **Initial Window (`i = 0..3`):** `{1, 12, -5, -6}`
  - `windowSum = 1 + 12 - 5 - 6 = 2`
  - `maxSum = 2`
- **Iteration 1 (`i = 4`):** Add `nums[4] = 50`, remove `nums[0] = 1` $\rightarrow$ window `{12, -5, -6, 50}`
  - `windowSum = 2 + 50 - 1 = 51`
  - `maxSum = max(2, 51) = 51`
- **Iteration 2 (`i = 5`):** Add `nums[5] = 3`, remove `nums[1] = 12` $\rightarrow$ window `{-5, -6, 50, 3}`
  - `windowSum = 51 + 3 - 12 = 42`
  - `maxSum = max(51, 42) = 51`

**Final Output:** `51.0 / 4 = 12.75`

### 4. Why This Works

There are $n - k + 1$ contiguous subarrays of length $k$, uniquely indexed by their right endpoint $i \in [k - 1, n - 1]$. Maintaining the running sum via incremental addition and eviction visits every valid window in a single linear pass.

### 5. Important Edge Cases

- **All negative numbers:** `nums = {-8, -3, -10, -2}`, `k = 2` $\rightarrow$ `maxSum` must be initialized to the first window sum (`-11`), **never** `0`, otherwise `0` would falsely beat every negative window sum.
- **Entire array is one window:** `k == nums.size()` $\rightarrow$ second loop does not execute; returns `windowSum / k`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Initial loop runs $k$ times and sliding loop runs $n - k$ times ($n$ additions/subtractions total). |
| **Space** | $O(1)$ | Only two scalar accumulators (`windowSum` and `maxSum`) are maintained. |

&gt; **Interview Pattern:** Fixed-Size Sliding Window. Whenever subarray length $k$ is fixed, compute the initial `[0..k-1]` state and update incrementally by adding `nums[i]` and removing `nums[i - k]`.
