---
title: Search in Rotated Sorted Array
order: 7
subsection: Binary Search
difficulty: Medium
leetcode: https://leetcode.com/problems/search-in-rotated-sorted-array/
tags: [dsa, cpp, binary-search, rotated-array]
---

# LeetCode 33 — Search in Rotated Sorted Array

**LeetCode:** [Search in Rotated Sorted Array](https://leetcode.com/problems/search-in-rotated-sorted-array/)

## Problem

An ascending sorted array of distinct integers `nums` was rotated at an unknown pivot index. Given the rotated array `nums` and an integer `target`, return the index of `target` if it exists in `nums`, or `-1` otherwise. Must run in $O(\log n)$ time.

**Example:**
```text
Input:  nums = {6, 7, 9, 1, 2, 4, 5}, target = 2
Output: 4
Explanation: 2 is at index 4 in the rotated array.
```

---

## Optimal Approach: Identify the Strictly Sorted Half

### 1. Core Intuition

When you split a rotated sorted array (with distinct elements) at `mid`, **at least one of `[low, mid]` or `[mid, high]` is guaranteed to be completely sorted**:
- If `nums[low] <= nums[mid]`, the **left half `[low, mid]` is sorted**:
  - Check if `nums[low] <= target && target < nums[mid]`. If so, `target` must be in `[low, mid - 1]`; otherwise, discard the left half (`low = mid + 1`).
- Else (`nums[low] > nums[mid]`), the **right half `[mid, high]` is sorted**:
  - Check if `nums[mid] < target && target <= nums[high]`. If so, `target` must be in `[mid + 1, high]`; otherwise, discard the right half (`high = mid - 1`).

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int search(vector<int>& nums, int target) {
        int low = 0;
        int high = static_cast<int>(nums.size()) - 1;

        while (low <= high) {
            int mid = low + (high - low) / 2;
            if (nums[mid] == target) return mid;

            if (nums[low] <= nums[mid]) {
                // Left half [low..mid] is sorted
                if (nums[low] <= target && target < nums[mid]) {
                    high = mid - 1;
                } else {
                    low = mid + 1;
                }
            } else {
                // Right half [mid..high] is sorted
                if (nums[mid] < target && target <= nums[high]) {
                    low = mid + 1;
                } else {
                    high = mid - 1;
                }
            }
        }

        return -1;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {6, 7, 9, 1, 2, 4, 5}`, `target = 2`

- **Step 1:** `low = 0, high = 6` $\rightarrow$ `mid = 3` (`nums[3] = 1`).
  - `nums[0] (6) <= nums[3] (1)` is `false` $\rightarrow$ right half `[3..6]` (`{1, 2, 4, 5}`) is sorted.
  - Is `1 < 2 <= 5`? Yes $\rightarrow$ `low = 4`.
- **Step 2:** `low = 4, high = 6` $\rightarrow$ `mid = 5` (`nums[5] = 4`).
  - `nums[4] (2) <= nums[5] (4)` is `true` $\rightarrow$ left half `[4..5]` (`{2, 4}`) is sorted.
  - Is `2 <= 2 < 4`? Yes $\rightarrow$ `high = 4`.
- **Step 3:** `low = 4, high = 4` $\rightarrow$ `mid = 4` (`nums[4] = 2 == target`) $\rightarrow$ return `4`.

### 4. Why This Works

There is at most one rotation drop (`nums[k] > nums[k + 1]`) in the entire array. That drop can lie in at most one of `[low, mid]` or `[mid, high]`, guaranteeing the other half is monotonically sorted and supports an exact range membership check.

### 5. Important Edge Cases

- **Two-element rotated array:** `nums = {3, 1}, target = 1` $\rightarrow$ `low = 0, high = 1, mid = 0`: `nums[0] <= nums[0]` is `true` (note the `<=`!), `3 <= 1 < 3` is `false`, sets `low = 1` and finds `1`. Using `<` instead of `<=` would fail here!
- **Unrotated array (`0` shifts):** `nums[low] <= nums[mid]` always holds, behaving identically to standard binary search.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(\log n)$ | Half of the search range is eliminated on every step. |
| **Space** | $O(1)$ | Constant scalar pointers. |

&gt; **Interview Pattern:** Rotated Sorted Array Partitioning. Always check `nums[low] <= nums[mid]` (inclusive `<=` for the 2-element `low == mid` case) to locate the sorted half, then test whether `target` falls inside that sorted half's endpoints.
