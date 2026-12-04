---
title: Find the Smallest Divisor Given a Threshold
order: 19
subsection: Binary Search
difficulty: Medium
leetcode: https://leetcode.com/problems/find-the-smallest-divisor-given-a-threshold/
tags: [dsa, cpp, binary-search, binary-search-on-answer, math]
---

# LeetCode 1283 — Find the Smallest Divisor Given a Threshold

**LeetCode:** [Find the Smallest Divisor Given a Threshold](https://leetcode.com/problems/find-the-smallest-divisor-given-a-threshold/)

## Problem

Given an array of integers `nums` and an integer `threshold`, choose a positive integer `divisor`, divide every element in `nums` by it (rounding each division **up** to the nearest integer), and sum the results. Find the **smallest** `divisor` such that the sum is less than or equal to `threshold`.

**Example:**
```text
Input:  nums = {1, 2, 5, 9}, threshold = 6
Output: 5
Explanation: For divisor = 5, ceil(1/5) + ceil(2/5) + ceil(5/5) + ceil(9/5) = 1 + 1 + 1 + 2 = 5 <= 6.
```

---

## Optimal Approach: Binary Search on Divisor (`[1, max(nums)]`)

### 1. Core Intuition

As `divisor` increases, every term $\lceil nums[i] / \text{divisor} \rceil$ decreases or stays constant, so the total sum is monotonically non-increasing:
- **Search Space:** `low = 1`, `high = max(nums)` (any divisor $\ge \max(nums)$ reduces every element to `1`, giving the minimum possible sum `nums.size() <= threshold`).
- **Predicate `withinThreshold(d)`:** Compute $\sum \lfloor (nums[i] + d - 1) / d \rfloor \le \text{threshold}$.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
    bool withinThreshold(const vector<int>& nums, int divisor, int threshold) {
        long long sum = 0;
        for (int x : nums) {
            sum += (x + divisor - 1) / divisor;
            if (sum > threshold) return false;
        }
        return true;
    }

public:
    int smallestDivisor(vector<int>& nums, int threshold) {
        int low = 1;
        int high = *max_element(nums.begin(), nums.end());

        while (low < high) {
            int mid = low + (high - low) / 2;

            if (withinThreshold(nums, mid, threshold)) {
                high = mid;
            } else {
                low = mid + 1;
            }
        }

        return low;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 2, 5, 9}`, `threshold = 6` (`low = 1, high = 9`)

- **Step 1:** `mid = 5` $\rightarrow$ `1 + 1 + 1 + 2 = 5 <= 6` (`true`) $\rightarrow$ `high = 5`.
- **Step 2:** `mid = 3` $\rightarrow$ `1 + 1 + 2 + 3 = 7 > 6` (`false`) $\rightarrow$ `low = 4`.
- **Step 3:** `mid = 4` $\rightarrow$ `1 + 1 + 2 + 3 = 7 > 6` (`false`) $\rightarrow$ `low = 5`.
- **Termination:** `low == high == 5` $\rightarrow$ return `5`.

### 4. Why This Works

The problem guarantees a valid answer exists (meaning `threshold >= nums.size()`), so `high = max(nums)` is always feasible and `while (low < high)` converges to the minimal divisor.

### 5. Important Edge Cases

- **Minimum threshold (`threshold == nums.size()`):** Every quotient must equal `1`, converging to `max(nums)`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \log M)$ | $O(n)$ sum check per binary search iteration where $M = \max(\text{nums})$. |
| **Space** | $O(1)$ | Constant scalar variables. |

&gt; **Interview Pattern:** Monotonic Ceiling-Quotient Search. Structurally identical to **Koko Eating Bananas**—use integer ceiling `(x + d - 1) / d` to avoid floating-point inaccuracy.
