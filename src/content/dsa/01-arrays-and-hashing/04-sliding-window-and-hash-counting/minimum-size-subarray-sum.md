---
title: Minimum Size Subarray Sum
order: 44
subsection: Sliding Window and Hash Counting
difficulty: Medium
leetcode: https://leetcode.com/problems/minimum-size-subarray-sum/
tags: [dsa, cpp, sliding-window, two-pointers, array]
---

# LeetCode 209 — Minimum Size Subarray Sum

**LeetCode:** [Minimum Size Subarray Sum](https://leetcode.com/problems/minimum-size-subarray-sum/)

## Problem

Given an array of **positive integers** `nums` and a positive integer `target`, return the **minimal length** of a contiguous subarray of which the sum is **greater than or equal to `target`**. If there is no such subarray, return `0`.

**Example:**
```text
Input:  target = 7, nums = {2, 3, 1, 2, 4, 3}
Output: 2
Explanation: Subarray {4, 3} has sum 7 >= 7 and minimal length 2.
```

---

## Optimal Approach: Monotonic Positive-Sum Sliding Window ($O(1)$ Space)

### 1. Core Intuition

Because every element in `nums` is **strictly positive**, expanding `right` strictly increases `windowSum` and advancing `left` strictly decreases `windowSum` (unlike LC 560 where negative values required a prefix-sum hash map):
1. Expand `right` from `0` to `n - 1`, adding `windowSum += nums[right]`.
2. While `windowSum >= target`:
   - Record `minLen = min(minLen, right - left + 1)`.
   - Shrink the window from the left: `windowSum -= nums[left++]`.
3. Return `minLen == INT_MAX ? 0 : minLen`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

class Solution {
public:
    int minSubArrayLen(int target, vector<int>& nums) {
        int left = 0;
        long long windowSum = 0;
        int minLen = INT_MAX;

        for (int right = 0; right < static_cast<int>(nums.size()); ++right) {
            windowSum += nums[right];

            while (windowSum >= target) {
                minLen = min(minLen, right - left + 1);
                windowSum -= nums[left++];
            }
        }

        return minLen == INT_MAX ? 0 : minLen;
    }
};
```

### 3. Detailed Dry Run

**Input:** `target = 7`, `nums = {2, 3, 1, 2, 4, 3}`

- `right = 0..3` (`{2, 3, 1, 2}`): `windowSum = 8 >= 7` $\rightarrow$ `minLen = 4`, pop `2` (`windowSum = 6, left = 1`).
- `right = 4` (`4`): `windowSum = 10 >= 7`:
  - `minLen = min(4, 4 - 1 + 1) = 4`, pop `3` (`windowSum = 7, left = 2`).
  - `minLen = min(4, 4 - 2 + 1) = 3`, pop `1` (`windowSum = 6, left = 3`).
- `right = 5` (`3`): `windowSum = 9 >= 7`:
  - `minLen = min(3, 5 - 3 + 1) = 3`, pop `2` (`windowSum = 7, left = 4`).
  - `minLen = min(3, 5 - 4 + 1) = 2`, pop `4` (`windowSum = 3, left = 5`).

**Final Output:** `2`

### 4. Why This Works

Strict positivity guarantees that once `[left, right]` reaches `windowSum >= target`, no longer window starting at `left` can ever be shorter, so advancing `left` permanently discards suboptimal windows without missing any valid shorter subarray.

### 5. Important Edge Cases

- **Total array sum `< target`:** `while` loop never executes; `minLen == INT_MAX` returns `0`.
- **Single element `>= target`:** `while` loop shrinks immediately to length `1` and returns `1`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Both `left` and `right` advance monotonically at most `n` steps. |
| **Space** | $O(1)$ | Constant scalar variables (beats $O(n)$ prefix-sum + binary search). |

> **Interview Pattern:** Positive-Input Sliding Window vs. Prefix Hash Map. Positive values restore window monotonicity ($O(n)$ time, $O(1)$ space); negative values break monotonicity and require Prefix Sum + Hash Map/Deque.
