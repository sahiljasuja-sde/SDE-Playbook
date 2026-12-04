---
title: Subarray Product Less Than K
order: 12
subsection: Sliding Window
difficulty: Medium
tags: [dsa, cpp, sliding-window, array]
---

# LeetCode 713 — Subarray Product Less Than K

**LeetCode:** [#713 Subarray Product Less Than K](https://leetcode.com/problems/subarray-product-less-than-k/) · Medium

## Problem

Given an array of integers `nums` and an integer `k`, return the number of contiguous subarrays where the product of all the elements in the subarray is **strictly less** than `k`.

**Example:**
```text
Input:  nums = {10, 5, 2, 6}, k = 100
Output: 8
Explanation: The 8 subarrays with product < 100 are:
{10}, {5}, {2}, {6}, {10, 5}, {5, 2}, {2, 6}, {5, 2, 6}.
Note that {10, 5, 2} is excluded because 10 * 5 * 2 = 100 is not strictly less than 100.
```

---

## Optimal Approach: Variable Sliding Window with Suffix Subarray Counting

### 1. Core Intuition

Since every element satisfies `nums[i] >= 1`, multiplying by `nums[right]` never decreases the product and dividing by `nums[left]` never increases it.

For each right endpoint `right`:
1. Multiply `prod *= nums[right]`.
2. While `prod >= k`, divide out `prod /= nums[left++]`.
3. Once `prod < k`, `[left, right]` is the longest valid subarray ending at `right`. Crucially, **every suffix** of `[left, right]`—namely `[left..right]`, `[left+1..right]`, ..., `[right..right]`—also has product $\le prod &lt; k$. There are exactly `right - left + 1` such subarrays!

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int numSubarrayProductLessThanK(vector<int>& nums, int k) {
        // Since nums[i] >= 1, no product can be strictly less than 1
        if (k <= 1) return 0;

        int left = 0;
        int count = 0;
        long long prod = 1;

        for (int right = 0; right < static_cast<int>(nums.size()); ++right) {
            prod *= nums[right];

            while (prod >= k) {
                prod /= nums[left++];
            }

            // Every subarray [l..right] with left <= l <= right is valid
            count += (right - left + 1);
        }

        return count;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {10, 5, 2, 6}`, `k = 100`  
**Initially:** `left = 0, prod = 1, count = 0`

- **`right = 0` (`10`):** `prod = 1 * 10 = 10 < 100`
  - Valid subarrays ending at `0`: `{10}` (`0 - 0 + 1 = 1`) $\rightarrow$ `count = 1`.
- **`right = 1` (`5`):** `prod = 10 * 5 = 50 < 100`
  - Valid subarrays ending at `1`: `{10, 5}`, `{5}` (`1 - 0 + 1 = 2`) $\rightarrow$ `count = 3`.
- **`right = 2` (`2`):** `prod = 50 * 2 = 100 >= 100`
  - Shrink `left = 0` (`prod = 100 / 10 = 10 < 100`), `left = 1`.
  - Valid subarrays ending at `2`: `{5, 2}`, `{2}` (`2 - 1 + 1 = 2`) $\rightarrow$ `count = 5`.
- **`right = 3` (`6`):** `prod = 10 * 6 = 60 < 100`
  - Valid subarrays ending at `3`: `{5, 2, 6}`, `{2, 6}`, `{6}` (`3 - 1 + 1 = 3`) $\rightarrow$ `count = 8`.

**Final Output:** `8`

### 4. Why This Works

Every non-empty contiguous subarray is uniquely partitioned by its right index `right`. Because `nums[i] >= 1`, the set of valid start indices `l` for a fixed `right` forms a single contiguous interval `[left, right]` of size `right - left + 1`.

### 5. Important Edge Cases

- **`k <= 1` (`k = 0` or `k = 1`):** Guarding `if (k <= 1) return 0;` at the top prevents `left` from advancing past `right` (`prod` stays `1 >= k` forever) and avoids unnecessary work.
- **Intermediate product overflow:** `nums[i] <= 1000` and `k <= 10^6`, so `prod * nums[right]` can reach $10^9$ before division—using `long long prod` keeps multiplication completely safe.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | `left` and `right` each traverse `nums` at most once. |
| **Space** | $O(1)$ | Only scalar variables (`left`, `count`, `prod`) are used. |

&gt; **Interview Pattern:** Subarray Counting with `count += right - left + 1`. Whenever a monotonic window invariant holds on `[left, right]` and is inherited by all sub-windows sharing `right`, add `right - left + 1` at every step of `right`.
