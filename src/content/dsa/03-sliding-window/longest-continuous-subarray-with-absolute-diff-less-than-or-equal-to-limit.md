---
title: Longest Continuous Subarray With Absolute Diff Less Than or Equal to Limit
order: 20
subsection: Sliding Window
difficulty: Medium
tags: [dsa, cpp, sliding-window, monotonic-deque, array]
---

# LeetCode 1438 — Longest Continuous Subarray With Absolute Diff Less Than or Equal to Limit

**LeetCode:** [#1438 Longest Continuous Subarray With Absolute Diff Less Than or Equal to Limit](https://leetcode.com/problems/longest-continuous-subarray-with-absolute-diff-less-than-or-equal-to-limit/) · Medium

## Problem

Given an array of integers `nums` and an integer `limit`, return the size of the longest non-empty subarray such that the absolute difference between any two elements of this subarray is less than or equal to `limit`.

**Example:**
```text
Input:  nums = {8, 2, 4, 7}, limit = 4
Output: 2
Explanation: Valid subarrays include {2, 4} (|2 - 4| = 2 <= 4) and {4, 7} (|4 - 7| = 3 <= 4), max length 2.
```

---

## Optimal Approach: Variable Sliding Window + Dual Monotonic Deques

### 1. Core Intuition

The maximum absolute difference between *any* two elements in `[left, right]` equals the difference between the window's **maximum** and **minimum**:
$$\max_{l \le i, j \le r} |nums[i] - nums[j]| = \max(nums[left..right]) - \min(nums[left..right])$$

Using a `multiset` gives $O(n \log n)$ time. To achieve **$O(n)$ time**, maintain two monotonic deques of indices:
1. `maxDq`: indices with values in **decreasing** order (`nums[maxDq.front()]` is window max).
2. `minDq`: indices with values in **increasing** order (`nums[minDq.front()]` is window min).

Whenever `nums[maxDq.front()] - nums[minDq.front()] > limit`, increment `left` and pop any front index `< left` from either deque.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <deque>
#include <vector>
using namespace std;

class Solution {
public:
    int longestSubarray(vector<int>& nums, int limit) {
        deque<int> maxDq;  // Monotonic decreasing values (stores indices)
        deque<int> minDq;  // Monotonic increasing values (stores indices)
        int left = 0;
        int best = 0;

        for (int right = 0; right < static_cast<int>(nums.size()); ++right) {
            while (!maxDq.empty() && nums[maxDq.back()] <= nums[right]) {
                maxDq.pop_back();
            }
            while (!minDq.empty() && nums[minDq.back()] >= nums[right]) {
                minDq.pop_back();
            }

            maxDq.push_back(right);
            minDq.push_back(right);

            // Shrink window until max - min <= limit
            while (nums[maxDq.front()] - nums[minDq.front()] > limit) {
                ++left;
                if (maxDq.front() < left) maxDq.pop_front();
                if (minDq.front() < left) minDq.pop_front();
            }

            best = max(best, right - left + 1);
        }

        return best;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {8, 2, 4, 7}`, `limit = 4`  
**Initially:** `left = 0, best = 0`

- **`right = 0` (`8`):** `maxDq = [0] (8)`, `minDq = [0] (8)`. Diff `8 - 8 = 0 <= 4` $\rightarrow$ `best = 1`.
- **`right = 1` (`2`):** `maxDq = [0, 1] (8, 2)`, `minDq = [1] (2)`.
  - Diff `8 - 2 = 6 > 4` $\rightarrow$ `left = 1`, `maxDq.front() (0) < 1` $\rightarrow$ pop `0` from `maxDq`.
  - Now `maxDq = [1] (2), minDq = [1] (2)`, diff `0 <= 4` $\rightarrow$ `best = 1`.
- **`right = 2` (`4`):** `maxDq = [2] (4)`, `minDq = [1, 2] (2, 4)`.
  - Diff `4 - 2 = 2 <= 4` $\rightarrow$ `best = max(1, 2 - 1 + 1) = 2`.
- **`right = 3` (`7`):** `maxDq = [3] (7)`, `minDq = [1, 2, 3] (2, 4, 7)`.
  - Diff `7 - 2 = 5 > 4` $\rightarrow$ `left = 2`, `minDq.front() (1) < 2` $\rightarrow$ pop `1` from `minDq`.
  - Now `maxDq = [3] (7), minDq = [2, 3] (4, 7)`, diff `7 - 4 = 3 <= 4` $\rightarrow$ `best = max(2, 3 - 2 + 1) = 2`.

**Final Output:** `2`

### 4. Why This Works

Shrinking a subarray can only decrease its maximum and increase its minimum, so `max - min` decreases monotonically as `left` moves right. Each index enters and leaves `maxDq` and `minDq` at most once.

### 5. Important Edge Cases

- **`limit == 0`:** Only identical adjacent elements satisfy `max - min == 0`, finding the longest constant run.
- **Single element:** `nums = {10}, limit = 0` $\rightarrow$ diff is `0 <= 0`, returns `1`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Amortized $O(1)$ per element across both deques (beats $O(n \log n)$ `std::multiset`). |
| **Space** | $O(n)$ | Both deques hold at most `n` indices in the worst case. |

&gt; **Interview Pattern:** Dual Monotonic Deques (`Max-Deque + Min-Deque`). Whenever a variable sliding window's validity depends on `max(window) - min(window) <= limit`, pair a decreasing deque with an increasing deque to track both extrema in $O(1)$ amortized time.
