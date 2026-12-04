---
title: Minimum Size Subarray Sum
order: 18
subsection: "Two Pointers & Sliding Window"
difficulty: Medium
leetcode: https://leetcode.com/problems/minimum-size-subarray-sum/
tags: [dsa, cpp, faang-160, sliding-window, arrays]
---

# LeetCode 209 — Minimum Size Subarray Sum

**LeetCode:** [Minimum Size Subarray Sum](https://leetcode.com/problems/minimum-size-subarray-sum/)

## Problem

Given an array of **positive** integers `nums` and a positive integer `target`, return the **minimal length** of a contiguous subarray of which the sum is greater than or equal to `target`. If there is no such subarray, return `0`.

**Example:**
```text
Input:  target = 7, nums = {2, 3, 1, 2, 4, 3}
Output: 2
Explanation: Subarray {4, 3} has sum 7 >= 7 with minimal length 2.
```

---

## Optimal Approach: Variable-Size Shrinking Sliding Window

### 1. Core Intuition

Because every element in `nums` is **strictly positive**, expanding the right boundary `r` strictly increases the window sum and contracting the left boundary `l` strictly decreases it:
1. Advance `r` from `0` to `n - 1`, adding `windowSum += nums[r]`.
2. While `windowSum >= target`, record `minLen = min(minLen, r - l + 1)`, subtract `windowSum -= nums[l]`, and advance `++l` to find the shortest valid suffix ending at `r`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

class Solution {
public:
    int minSubArrayLen(int target, vector<int>& nums) {
        int n = static_cast<int>(nums.size());
        int l = 0;
        long long windowSum = 0;
        int minLen = INT_MAX;

        for (int r = 0; r < n; ++r) {
            windowSum += nums[r];

            while (windowSum >= target) {
                minLen = min(minLen, r - l + 1);
                windowSum -= nums[l];
                ++l;
            }
        }

        return (minLen == INT_MAX) ? 0 : minLen;
    }
};
```

### 3. Detailed Dry Run

**Input:** `target = 7`, `nums = {2, 3, 1, 2, 4, 3}`

- `r = 0..3`: `windowSum` grows `2 -> 5 -> 6 -> 8 >= 7` $\rightarrow$ `minLen = 4` (`{2,3,1,2}`), shrinks `l` to `1` (`windowSum = 6`).
- `r = 4` (`4`): `windowSum = 10 >= 7` $\rightarrow$ `minLen = 4` (`l=1..4`), shrinks `l` to `2` (`windowSum = 7 >= 7`) $\rightarrow$ `minLen = 3` (`l=2..4`), shrinks `l` to `3` (`windowSum = 6`).
- `r = 5` (`3`): `windowSum = 9 >= 7` $\rightarrow$ `minLen = 3` (`l=3..5`), shrinks `l` to `4` (`windowSum = 7 >= 7`) $\rightarrow$ `minLen = 2` (`{4,3}`), shrinks `l` to `5` (`windowSum = 3`).

**Final Output:** `2`

### 4. Why This Works

Positivity guarantees that once `[l, r]` is minimal for `r`, no shorter valid subarray ending at `r + 1` can start before `l`, so `l` never needs to move backward.

### 5. Important Edge Cases & Follow-Ups

- **Total array sum `< target` (`target = 11, nums = {1, 1, 1}`):** `minLen` remains `INT_MAX` and returns `0`.
- **Follow-up — Negative numbers allowed (LC 862):** Sliding window breaks because shrinking `l` can *increase* the sum; use Prefix Sums + a Monotonic Increasing Deque in $O(n)$ time.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Both `r` and `l` advance at most $n$ times across the entire execution. |
| **Space** | $O(1)$ | Uses only scalar window state variables. |

> **Interview Pattern:** Expand-for-Validity, Shrink-for-Minimality Sliding Window. Valid strictly because positive elements guarantee window-sum monotonicity.
