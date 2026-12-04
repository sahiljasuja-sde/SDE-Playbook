---
title: Find First and Last Position of Element in Sorted Array
order: 3
subsection: Binary Search
difficulty: Medium
leetcode: https://leetcode.com/problems/find-first-and-last-position-of-element-in-sorted-array/
tags: [dsa, cpp, binary-search, lower-bound, array]
---

# LeetCode 34 — Find First and Last Position of Element in Sorted Array

**LeetCode:** [Find First and Last Position of Element in Sorted Array](https://leetcode.com/problems/find-first-and-last-position-of-element-in-sorted-array/)

## Problem

Given a non-decreasing integer array `nums` and a `target` value, find the starting and ending 0-based indices of `target` in `nums`. If `target` does not exist in the array, return `{-1, -1}`. Must run in $O(\log n)$ time.

**Example:**
```text
Input:  nums = {3, 6, 8, 8, 8, 12}, target = 8
Output: {2, 4}
Explanation: 8 first appears at index 2 and last appears at index 4.
```

---

## Optimal Approach: Dual Lower Bound Calls

### 1. Core Intuition

Write a single reusable `lowerBound(nums, target)` helper that returns the first index `i` where `nums[i] >= target`:
1. **First occurrence:** `first = lowerBound(nums, target)`. If `first == nums.size()` or `nums[first] != target`, `target` is not present—return `{-1, -1}`.
2. **Last occurrence:** The first index strictly greater than `target` is `lowerBound(nums, target + 1)`. Therefore, the last index equal to `target` is `lowerBound(nums, target + 1) - 1`.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
    int lowerBound(const vector<int>& nums, int target) {
        int low = 0;
        int high = static_cast<int>(nums.size());

        while (low < high) {
            int mid = low + (high - low) / 2;
            if (nums[mid] >= target) {
                high = mid;
            } else {
                low = mid + 1;
            }
        }
        return low;
    }

public:
    vector<int> searchRange(vector<int>& nums, int target) {
        int first = lowerBound(nums, target);
        if (first == static_cast<int>(nums.size()) || nums[first] != target) {
            return {-1, -1};
        }

        // Safe from target + 1 overflow if target == INT_MAX by searching from 'first'
        int last = (target == INT_MAX)
                       ? static_cast<int>(nums.size()) - 1
                       : lowerBound(nums, target + 1) - 1;

        return {first, last};
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {3, 6, 8, 8, 8, 12}`, `target = 8` (`n = 6`)

1. **`lowerBound(nums, 8)`:**
   - `[0, 6)` $\rightarrow$ `mid = 3` (`8 >= 8`) $\rightarrow$ `high = 3`.
   - `[0, 3)` $\rightarrow$ `mid = 1` (`6 < 8`) $\rightarrow$ `low = 2`.
   - `[2, 3)` $\rightarrow$ `mid = 2` (`8 >= 8`) $\rightarrow$ `high = 2` $\rightarrow$ returns `first = 2`.
   - `nums[2] == 8`, so `target` exists.
2. **`lowerBound(nums, 9)`:**
   - `[0, 6)` $\rightarrow$ `mid = 3` (`8 < 9`) $\rightarrow$ `low = 4`.
   - `[4, 6)` $\rightarrow$ `mid = 5` (`12 >= 9`) $\rightarrow$ `high = 5`.
   - `[4, 5)` $\rightarrow$ `mid = 4` (`8 < 9`) $\rightarrow$ `low = 5` $\rightarrow$ returns `5`.
3. **Result:** `{first, 5 - 1} = {2, 4}`.

### 4. Why This Works

In a sorted array, all occurrences of `target` form a single contiguous block `[first, last]`. `lowerBound(target)` pinpoints the left boundary of that block, while `lowerBound(target + 1)` pinpoints the first element after the block.

### 5. Important Edge Cases

- **Empty array `nums = {}`:** `lowerBound` returns `0 == nums.size()`, immediately returning `{-1, -1}`.
- **`target == INT_MAX`:** Guarding `target == INT_MAX` prevents signed integer overflow on `target + 1`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(\log n)$ | Two independent $O(\log n)$ binary searches. |
| **Space** | $O(1)$ | No extra data structures allocated. |

&gt; **Interview Pattern:** Lower-Bound Composition (`upper_bound(x) == lower_bound(x + 1)`). A single `lowerBound` primitive suffices to find both start and end boundaries of any target value.
