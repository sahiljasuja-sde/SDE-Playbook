---
title: Longest Turbulent Subarray
order: 1013
difficulty: Medium
leetcode: https://leetcode.com/problems/longest-turbulent-subarray/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, kadane, sliding-window]
subsection: "Dynamic Programming - Kadane and Subarray Optimization"
---

# LeetCode 978 — Longest Turbulent Subarray

**LeetCode:** [Longest Turbulent Subarray](https://leetcode.com/problems/longest-turbulent-subarray/)

## Problem

Given an integer array `arr`, return *the length of a maximum size turbulent **subarray** of `arr`*. A subarray is **turbulent** if the comparison sign flips between each adjacent pair of elements in the subarray (`>` alternates with `<`).

**Example:**
```text
Input:  arr = {9, 4, 2, 10, 7, 8, 8, 1, 9}
Output: 5
Explanation: Subarray {4, 2, 10, 7, 8} has strictly alternating signs (4 > 2 < 10 > 7 < 8) of length 5.
```

---

## Optimal Approach: Contiguous Alternating-Sign Kadane DP ($O(1)$ Space)

### 1. Core Intuition

Unlike Wiggle Subsequence (LC 376), a subarray must be **contiguous**—so any repeated comparison sign or equality immediately resets the broken direction back to length `1`:
- `inc`: length of longest turbulent **contiguous** subarray ending at `i` with `arr[i - 1] < arr[i]`.
- `dec`: length of longest turbulent **contiguous** subarray ending at `i` with `arr[i - 1] > arr[i]`.

At index `i` (`1 <= i < n`):
- `arr[i] > arr[i - 1]`: `inc = dec + 1; dec = 1;`
- `arr[i] < arr[i - 1]`: `dec = inc + 1; inc = 1;`
- `arr[i] == arr[i - 1]`: `inc = 1; dec = 1;`

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int maxTurbulenceSize(vector<int>& arr) {
        int inc = 1;
        int dec = 1;
        int maxLen = 1;

        for (size_t i = 1; i < arr.size(); ++i) {
            if (arr[i] > arr[i - 1]) {
                inc = dec + 1;
                dec = 1;
            } else if (arr[i] < arr[i - 1]) {
                dec = inc + 1;
                inc = 1;
            } else {
                inc = 1;
                dec = 1;
            }
            maxLen = max({maxLen, inc, dec});
        }

        return maxLen;
    }
};
```

### 3. Detailed Dry Run

**Input:** `arr = {9, 4, 2, 10, 7, 8, 8, 1, 9}`

- Init: `inc = 1, dec = 1, maxLen = 1`.
- `9 -> 4` (`<`): `dec = 2, inc = 1, maxLen = 2`.
- `4 -> 2` (`<`): `dec = 2, inc = 1, maxLen = 2`.
- `2 -> 10` (`>`): `inc = 3, dec = 1, maxLen = 3`.
- `10 -> 7` (`<`): `dec = 4, inc = 1, maxLen = 4`.
- `7 -> 8` (`>`): `inc = 5, dec = 1, maxLen = 5`.
- `8 -> 8` (`==`): `inc = 1, dec = 1, maxLen = 5`.
- `8 -> 1` (`<`): `dec = 2, inc = 1, maxLen = 5`.
- `1 -> 9` (`>`): `inc = 3, dec = 1, maxLen = 5`.

**Final Output:** `5`

### 4. Why This Works

Resetting the opposite state (`dec = 1` on `>`, `inc = 1` on `<`, and both on `==`) enforces strict contiguity so two consecutive climbs (`2 -> 4 -> 6`) start a fresh 2-element window `{4, 6}` rather than carrying over `2`.

### 5. Important Edge Cases & Follow-Ups

- **Single element (`arr = {100}`):** Loop runs 0 times and returns `1`.
- **All equal (`arr = {4, 4, 4}`):** `inc` and `dec` stay `1`, returning `1`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass over `arr`. |
| **Space** | $O(1)$ | Uses three scalar integer variables (`inc`, `dec`, `maxLen`). |

> **Interview Pattern:** Contiguous Alternating-Direction Kadane (reset the non-taken direction to `1` on every step, and reset both to `1` on equality).
