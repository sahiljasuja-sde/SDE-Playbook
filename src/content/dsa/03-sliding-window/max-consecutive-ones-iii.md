---
title: Max Consecutive Ones III
order: 10
subsection: Sliding Window
difficulty: Medium
tags: [dsa, cpp, sliding-window, array]
---

# LeetCode 1004 — Max Consecutive Ones III

**LeetCode:** [#1004 Max Consecutive Ones III](https://leetcode.com/problems/max-consecutive-ones-iii/) · Medium

## Problem

Given a binary array `nums` and an integer `k`, return the maximum number of consecutive `1`s in the array if you can flip at most `k` `0`s.

**Example:**
```text
Input:  nums = {1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 0}, k = 2
Output: 6
Explanation: Flipping the zeroes at indices 5 and 10 produces {1, 1, 1, 0, 0, [1, 1, 1, 1, 1, 1]}, length 6.
```

---

## Optimal Approach: Variable Sliding Window (At Most K Zeroes)

### 1. Core Intuition

Reframe the problem: instead of physically mutating `0`s to `1`s, a contiguous subarray `[left, right]` can be turned into all `1`s using at most `k` flips **if and only if it contains at most `k` zeroes**.

Expand `right` across `nums`, counting `zeros` inside `[left, right]`. Whenever `zeros > k`, advance `left` until a zero is evicted (`zeros <= k`), and update `maxLen = max(maxLen, right - left + 1)`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int longestOnes(vector<int>& nums, int k) {
        int left = 0;
        int zeros = 0;
        int maxLen = 0;

        for (int right = 0; right < static_cast<int>(nums.size()); ++right) {
            if (nums[right] == 0) {
                ++zeros;
            }

            // Shrink left until zero count is within flip budget k
            while (zeros > k) {
                if (nums[left] == 0) {
                    --zeros;
                }
                ++left;
            }

            maxLen = max(maxLen, right - left + 1);
        }

        return maxLen;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 0}`, `k = 2`  
**Initially:** `left = 0, zeros = 0, maxLen = 0`

- **`right = 0..2` (`1, 1, 1`):** `zeros = 0 <= 2` $\rightarrow$ `maxLen = 3`.
- **`right = 3` (`0`):** `zeros = 1 <= 2` $\rightarrow$ `maxLen = 4`.
- **`right = 4` (`0`):** `zeros = 2 <= 2` $\rightarrow$ `maxLen = 5` (`[0..4]`).
- **`right = 5` (`0`):** `zeros = 3 > 2`:
  - `left` advances past `0, 1, 2` (`1`s) and evicts `nums[3] = 0` $\rightarrow$ `left = 4`, `zeros = 2`.
  - `maxLen = max(5, 5 - 4 + 1) = 5`.
- **`right = 6..9` (`1, 1, 1, 1`):** `zeros` stays `2`, window `[4..9]` reaches `maxLen = 9 - 4 + 1 = 6`.
- **`right = 10` (`0`):** `zeros = 3 > 2` $\rightarrow$ evicts `nums[4] = 0`, `left = 5`, window `[5..10]` has length `6`.

**Final Output:** `6`

### 4. Why This Works

Zero count in `[left, right]` is non-decreasing when `right` moves right and non-increasing when `left` moves right. Therefore, `[left, right]` is always the longest valid window ending at `right`.

### 5. Important Edge Cases

- **`k == 0`:** Window shrinks immediately whenever `nums[right] == 0`, finding the longest contiguous run of existing `1`s.
- **`k >= nums.size()`:** `zeros` never exceeds `k`, returning `nums.size()`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass; `left` and `right` each advance at most $n$ times. |
| **Space** | $O(1)$ | Only three scalar integer counters (`left`, `zeros`, `maxLen`). |

&gt; **Interview Pattern:** Budget-Constrained Variable Window. Whenever you can modify at most $k$ "bad" elements to make a contiguous segment uniform, track `badCount` and shrink `left` while `badCount > k`.
