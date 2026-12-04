---
title: Count Subarrays Where Max Element Appears at Least K Times
order: 18
subsection: Sliding Window
difficulty: Medium
tags: [dsa, cpp, sliding-window, array]
---

# LeetCode 2962 — Count Subarrays Where Max Element Appears at Least K Times

**LeetCode:** [#2962 Count Subarrays Where Max Element Appears at Least K Times](https://leetcode.com/problems/count-subarrays-where-max-element-appears-at-least-k-times/) · Medium

## Problem

You are given an integer array `nums` and a positive integer `k`. Return the number of subarrays where the **maximum** element of `nums` appears **at least** `k` times in that subarray.

**Example:**
```text
Input:  nums = {1, 3, 2, 3, 3}, k = 2
Output: 6
Explanation: The subarrays that contain the element 3 at least 2 times are:
{1, 3, 2, 3}, {1, 3, 2, 3, 3}, {3, 2, 3}, {3, 2, 3, 3}, {2, 3, 3}, and {3, 3}.
```

---

## Optimal Approach: Variable Sliding Window with Suffix Extension Counting

### 1. Core Intuition

First find the global maximum value `mx = *max_element(nums.begin(), nums.end())`.

Maintain a window `[left, right]` tracking `maxCount` (how many times `mx` appears inside `[left, right]`):
1. Expand `right`; if `nums[right] == mx`, increment `maxCount`.
2. The moment `maxCount == k`, `[left, right]` is the **shortest** valid window starting at `left` that contains `k` copies of `mx`.
3. Consequently, extending the right endpoint to `right, right + 1, ..., n - 1` keeps `maxCount >= k`. There are `n - right` such valid subarrays starting at `left`!
4. Add `n - right` to `ans` and increment `left` (decrementing `maxCount` when `nums[left]` equals `mx`) until `maxCount < k`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    long long countSubarrays(vector<int>& nums, int k) {
        int n = static_cast<int>(nums.size());
        int mx = *max_element(nums.begin(), nums.end());

        int left = 0;
        int maxCount = 0;
        long long ans = 0;

        for (int right = 0; right < n; ++right) {
            if (nums[right] == mx) {
                ++maxCount;
            }

            // For each valid left, every end index r in [right, n - 1] is valid
            while (maxCount == k) {
                ans += (n - right);
                if (nums[left] == mx) {
                    --maxCount;
                }
                ++left;
            }
        }

        return ans;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 3, 2, 3, 3}`, `k = 2` (`n = 5, mx = 3`)  
**Initially:** `left = 0, maxCount = 0, ans = 0`

- **`right = 0` (`1`):** `maxCount = 0`.
- **`right = 1` (`3`):** `maxCount = 1`.
- **`right = 2` (`2`):** `maxCount = 1`.
- **`right = 3` (`3`):** `maxCount = 2 == k`:
  - `left = 0` (`1`): `ans += 5 - 3 = 2` (`{1,3,2,3}` and `{1,3,2,3,3}`), `left = 1`.
  - `left = 1` (`3`): `ans += 5 - 3 = 2` (`{3,2,3}` and `{3,2,3,3}`), `maxCount` drops to `1`, `left = 2`.
- **`right = 4` (`3`):** `maxCount = 2 == k`:
  - `left = 2` (`2`): `ans += 5 - 4 = 1` (`{2,3,3}`), `left = 3`.
  - `left = 3` (`3`): `ans += 5 - 4 = 1` (`{3,3}`), `maxCount` drops to `1`, `left = 4`.

**Final Output:** `2 + 2 + 1 + 1 = 6`

### 4. Why This Works

Every valid subarray `[l, r]` has a unique **earliest** right endpoint `right >= l` where the $k$-th occurrence of `mx` inside `[l, r]` is reached. Our inner `while` loop visits each valid left index `l` at that exact minimal `right` and counts all `n - right` extensions `[l, right..n-1]` once.

### 5. Important Edge Cases

- **`k` exceeds total frequency of `mx`:** `maxCount` never reaches `k`, returning `0`.
- **32-bit overflow:** When `n = 10^5`, `k = 1`, and all elements are equal, `ans = n * (n + 1) / 2 ≈ 5 * 10^9 > INT_MAX`, requiring `long long ans`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | One pass to find `mx` plus one linear sliding-window pass. |
| **Space** | $O(1)$ | Constant scalar variables (`left`, `maxCount`, `ans`). |

&gt; **Interview Pattern:** At-Least-$K$ Suffix Extension Counting. When a monotonic property becomes true at `right` and stays true for all `r >= right`, shrink `left` inside `while (valid)` and add `n - right` for each valid start index `left`.
