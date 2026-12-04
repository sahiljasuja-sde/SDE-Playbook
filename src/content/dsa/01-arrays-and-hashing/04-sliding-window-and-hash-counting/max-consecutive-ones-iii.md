---
title: Max Consecutive Ones III
order: 42
subsection: Sliding Window and Hash Counting
difficulty: Medium
leetcode: https://leetcode.com/problems/max-consecutive-ones-iii/
tags: [dsa, cpp, hashing, sliding-window, array]
---

# LeetCode 1004 — Max Consecutive Ones III

**LeetCode:** [Max Consecutive Ones III](https://leetcode.com/problems/max-consecutive-ones-iii/)

## Problem

Given a binary array `nums` and an integer `k`, return the **maximum number of consecutive `1`s** in the array if you can flip **at most `k` `0`s**.

**Example:**
```text
Input:  nums = {1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 0}, k = 2
Output: 6
Explanation: Flipping the two 0s at indices 4 and 5 creates six consecutive 1s from index 4 to 9.
```

---

## Optimal Approach: Budget-Constrained Sliding Window (`zeroCount <= k`)

### 1. Core Intuition

Reframe the problem: find the **longest contiguous subarray containing at most `k` zeroes**.
1. Track `zeroCount` (the frequency of `0`s inside `[left, right]`).
2. Expand `right`: if `nums[right] == 0`, increment `++zeroCount`.
3. While `zeroCount > k`, shrink from `left`: if `nums[left++] == 0`, decrement `--zeroCount`.
4. Update `maxLen = max(maxLen, right - left + 1)`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int longestOnes(vector<int>& nums, int k) {
        int left = 0;
        int zeroCount = 0;
        int maxLen = 0;

        for (int right = 0; right < static_cast<int>(nums.size()); ++right) {
            if (nums[right] == 0) {
                ++zeroCount;
            }

            while (zeroCount > k) {
                if (nums[left++] == 0) {
                    --zeroCount;
                }
            }

            maxLen = max(maxLen, right - left + 1);
        }

        return maxLen;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 0}`, `k = 2`

- `right = 0..4`: `[1, 1, 1, 0, 0]`, `zeroCount = 2 <= 2` $\rightarrow$ `maxLen = 5`.
- `right = 5` (`0`): `zeroCount = 3 > 2` $\rightarrow$ advance `left` past `1, 1, 1, 0` (`left = 4`), `zeroCount = 2`.
- `right = 6..9` (`1, 1, 1, 1`): `[0, 0, 1, 1, 1, 1]` (`left = 4, right = 9`), `zeroCount = 2 <= 2` $\rightarrow$ `maxLen = 6`.
- `right = 10` (`0`): `zeroCount = 3 > 2` $\rightarrow$ `left = 5`, `maxLen = 6`.

**Final Output:** `6`

### 4. Why This Works

Any window with `zeroCount <= k` can be turned into all `1`s using at most `k` flips, and the sliding window maintains the widest valid window ending at every `right`.

### 5. Important Edge Cases

- **`k == 0`:** Measures the longest existing streak of `1`s without any flips.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Both `left` and `right` move forward across `nums` at most once. |
| **Space** | $O(1)$ | Constant integer counters (`left`, `zeroCount`, `maxLen`). |

> **Interview Pattern:** Violation-Budget Sliding Window (`violations <= K`). Whenever allowed up to `K` replacements/flips to make a contiguous run uniform, track the window's violation count and shrink `left` whenever `violations > K`.
