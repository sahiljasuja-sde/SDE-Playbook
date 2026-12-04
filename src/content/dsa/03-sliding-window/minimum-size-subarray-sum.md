---
title: Minimum Size Subarray Sum
order: 8
subsection: Sliding Window
difficulty: Medium
tags: [dsa, cpp, sliding-window, array]
---

# LeetCode 209 — Minimum Size Subarray Sum

**LeetCode:** [#209 Minimum Size Subarray Sum](https://leetcode.com/problems/minimum-size-subarray-sum/) · Medium

## Problem

Given an array of **positive** integers `nums` and a positive integer `target`, return the minimal length of a contiguous subarray of which the sum is greater than or equal to `target`. If there is no such subarray, return `0` instead.

**Example:**
```text
Input:  target = 7, nums = {2, 3, 1, 2, 4, 3}
Output: 2
Explanation: The subarray {4, 3} has the minimal length 2 under the problem constraint.
```

---

## Optimal Approach: Variable-Size Shrinking Window (Shortest Valid)

### 1. Core Intuition

Because every element in `nums` is **strictly positive** (`nums[i] >= 1`), the subarray sum is strictly monotonic:
- Expanding `right` strictly increases `windowSum`.
- Advancing `left` strictly decreases `windowSum`.

Whenever `windowSum >= target`, the current window `[left, right]` is valid. To minimize length, greedily record `right - left + 1` and advance `left` (`windowSum -= nums[left++]`) for as long as `windowSum >= target` still holds.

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
        int minLen = INT_MAX;
        long long windowSum = 0;

        for (int right = 0; right < static_cast<int>(nums.size()); ++right) {
            windowSum += nums[right];

            // Shrink from the left while the window remains valid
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
**Initially:** `left = 0, windowSum = 0, minLen = INT_MAX`

- **`right = 0..2` (`{2, 3, 1}`):** `windowSum = 6 < 7`.
- **`right = 3` (`{2, 3, 1, 2}`):** `windowSum = 8 >= 7`
  - Record `minLen = min(INT_MAX, 3 - 0 + 1) = 4`.
  - Shrink `left = 0` (`-2`) $\rightarrow$ `windowSum = 6 < 7`, `left = 1`.
- **`right = 4` (`{3, 1, 2, 4}`):** `windowSum = 10 >= 7`
  - Record `minLen = min(4, 4 - 1 + 1) = 4`.
  - Shrink `left = 1` (`-3`) $\rightarrow$ `windowSum = 7 >= 7`, `left = 2`.
  - Record `minLen = min(4, 4 - 2 + 1) = 3`.
  - Shrink `left = 2` (`-1`) $\rightarrow$ `windowSum = 6 < 7`, `left = 3`.
- **`right = 5` (`{2, 4, 3}`):** `windowSum = 9 >= 7`
  - Record `minLen = min(3, 5 - 3 + 1) = 3`.
  - Shrink `left = 3` (`-2`) $\rightarrow$ `windowSum = 7 >= 7`, `left = 4`.
  - Record `minLen = min(3, 5 - 4 + 1) = 2` (`{4, 3}`).
  - Shrink `left = 4` (`-4`) $\rightarrow$ `windowSum = 3 < 7`, `left = 5`.

**Final Output:** `2`

### 4. Why This Works

For each right endpoint `right`, the `while` loop finds the **largest** `left` such that `sum(left..right) >= target`. Since `left` only moves forward (never resets), `left` and `right` each traverse at most `n` steps across the entire execution.

### 5. Important Edge Cases

- **No valid subarray:** `target = 100, nums = {1, 2, 3}` $\rightarrow$ `minLen` stays `INT_MAX`, returns `0`.
- **Single element satisfies target:** `target = 4, nums = {1, 4, 4}` $\rightarrow$ `left` catches up to `right`, recording length `1`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Both `left` and `right` increment at most $n$ times ($2n$ operations total). |
| **Space** | $O(1)$ | Constant scalar variables (`left`, `minLen`, `windowSum`). |

&gt; **Interview Pattern:** Shortest-Valid Variable Sliding Window. Notice the structural difference from longest-valid windows: for **shortest**, you update `minLen` **inside** the `while (valid)` shrinking loop; for **longest**, you update `maxLen` **outside** the `while (invalid)` shrinking loop.
