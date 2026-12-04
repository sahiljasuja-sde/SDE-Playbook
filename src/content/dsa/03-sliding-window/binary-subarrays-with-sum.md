---
title: Binary Subarrays With Sum
order: 15
subsection: Sliding Window
difficulty: Medium
tags: [dsa, cpp, sliding-window, exact-k, array]
---

# LeetCode 930 — Binary Subarrays With Sum

**LeetCode:** [#930 Binary Subarrays With Sum](https://leetcode.com/problems/binary-subarrays-with-sum/) · Medium

## Problem

Given a binary array `nums` and an integer `goal`, return the number of non-empty contiguous subarrays with a sum equal to `goal`.

**Example:**
```text
Input:  nums = {1, 0, 1, 0, 1}, goal = 2
Output: 4
Explanation: The 4 subarrays with sum 2 are:
{1, 0, 1} (indices 0..2), {1, 0, 1, 0} (0..3), {0, 1, 0, 1} (1..4), and {1, 0, 1} (2..4).
```

---

## Optimal Approach: Exact-Sum Sliding Window (`AtMost(goal) - AtMost(goal - 1)`)

### 1. Core Intuition

A prefix-sum hash map solves this in $O(n)$ space, but because `nums[i] \in \{0, 1\}` (non-negative), we can achieve **$O(1)$ auxiliary space** using a sliding window.

Notice why `0`s prevent a single pass: adding or removing a `0` leaves `windowSum` unchanged, so multiple left boundaries have the exact same sum `goal`. Applying:
$$\text{Exact}(\text{goal}) = \text{AtMost}(\text{goal}) - \text{AtMost}(\text{goal} - 1)$$
eliminates that ambiguity because `windowSum <= goal` holds for every suffix of `[left, right]`.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
    int atMost(const vector<int>& nums, int goal) {
        if (goal < 0) return 0;

        int left = 0;
        int windowSum = 0;
        int count = 0;

        for (int right = 0; right < static_cast<int>(nums.size()); ++right) {
            windowSum += nums[right];

            while (windowSum > goal) {
                windowSum -= nums[left++];
            }

            count += (right - left + 1);
        }

        return count;
    }

public:
    int numSubarraysWithSum(vector<int>& nums, int goal) {
        return atMost(nums, goal) - atMost(nums, goal - 1);
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 0, 1, 0, 1}`, `goal = 2`

1. **Compute `atMost(nums, 2)`:**
   - `right = 0` (`1`): `sum = 1, left = 0` $\rightarrow$ `+1` (`count = 1`).
   - `right = 1` (`0`): `sum = 1, left = 0` $\rightarrow$ `+2` (`count = 3`).
   - `right = 2` (`1`): `sum = 2, left = 0` $\rightarrow$ `+3` (`count = 6`).
   - `right = 3` (`0`): `sum = 2, left = 0` $\rightarrow$ `+4` (`count = 10`).
   - `right = 4` (`1`): `sum = 3 > 2` $\rightarrow$ evict `nums[0] = 1` (`sum = 2, left = 1`) $\rightarrow$ `+4` (`count = 14`).
2. **Compute `atMost(nums, 1)`:**
   - `right = 0` (`1`): `sum = 1, left = 0` $\rightarrow$ `+1` (`count = 1`).
   - `right = 1` (`0`): `sum = 1, left = 0` $\rightarrow$ `+2` (`count = 3`).
   - `right = 2` (`1`): `sum = 2 > 1` $\rightarrow$ evict `nums[0] = 1` (`sum = 1, left = 1`) $\rightarrow$ `+2` (`count = 5`).
   - `right = 3` (`0`): `sum = 1, left = 1` $\rightarrow$ `+3` (`count = 8`).
   - `right = 4` (`1`): `sum = 2 > 1` $\rightarrow$ evict `nums[1] = 0`, `nums[2] = 1` (`sum = 1, left = 3`) $\rightarrow$ `+2` (`count = 10`).
3. **Subtract:**
   - `14 - 10 = 4`.

### 4. Why This Works

Because all elements are $\ge 0$, `windowSum` is monotonically non-decreasing as `right` advances and non-increasing as `left` advances. Every subarray with sum $\le \text{goal}$ is counted once in `atMost(goal)`, and every subarray with sum $\le \text{goal} - 1$ is subtracted out.

### 5. Important Edge Cases

- **`goal == 0`:** `goal - 1` is `-1`; `if (goal < 0) return 0;` returns `0`, while `atMost(nums, 0)` counts all contiguous subarrays of `0`s.
- **All zeroes:** `nums = {0, 0, 0, 0}, goal = 0` $\rightarrow$ `1 + 2 + 3 + 4 = 10` subarrays.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Two linear scans over `nums` with amortized $O(1)$ pointer movement. |
| **Space** | $O(1)$ | Outperforms the $O(n)$ prefix-sum hash map approach in memory usage. |

&gt; **Interview Pattern:** $O(1)$-Space Exact Sum on Non-Negative Arrays. When elements are $\ge 0$ (no negatives), replace an $O(n)$-space prefix-sum hash map with `atMost(goal) - atMost(goal - 1)` in $O(1)$ space.
