---
title: Find First and Last Position of Element in Sorted Array
order: 27
subsection: "Binary Search"
difficulty: Medium
leetcode: https://leetcode.com/problems/find-first-and-last-position-of-element-in-sorted-array/
tags: [dsa, cpp, faang-160, binary-search, arrays]
---

# LeetCode 34 — Find First and Last Position of Element in Sorted Array

**LeetCode:** [Find First and Last Position of Element in Sorted Array](https://leetcode.com/problems/find-first-and-last-position-of-element-in-sorted-array/)

## Problem

Given an array of integers `nums` sorted in non-decreasing order, find the **starting and ending position** of a given `target` value. If `target` is not found in the array, return `{-1, -1}`. You must write an algorithm with **$O(\log n)$ runtime complexity**.

**Example:**
```text
Input:  nums = {5, 7, 7, 8, 8, 10}, target = 8
Output: {3, 4}
Explanation: Two biased binary searches locate the leftmost (index 3) and rightmost (index 4) occurrences of 8.
```

---

## Optimal Approach: Dual Biased Boundary Binary Searches

### 1. Core Intuition

Run two $O(\log n)$ binary searches that record a candidate index whenever `nums[mid] == target` and continue shrinking toward the desired boundary:
1. **Leftmost bound (`findFirst = true`):** When `nums[mid] == target`, record `ans = mid` and continue searching left (`r = mid - 1`).
2. **Rightmost bound (`findFirst = false`):** When `nums[mid] == target`, record `ans = mid` and continue searching right (`l = mid + 1`).
3. If the first search returns `-1`, `target` does not exist—return `{-1, -1}` immediately without running the second search.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
    static int findBound(const vector<int>& nums, int target, bool findFirst) {
        int l = 0;
        int r = static_cast<int>(nums.size()) - 1;
        int bound = -1;

        while (l <= r) {
            int mid = l + (r - l) / 2;
            if (nums[mid] == target) {
                bound = mid;
                if (findFirst) {
                    r = mid - 1;
                } else {
                    l = mid + 1;
                }
            } else if (nums[mid] < target) {
                l = mid + 1;
            } else {
                r = mid - 1;
            }
        }

        return bound;
    }

public:
    vector<int> searchRange(vector<int>& nums, int target) {
        int first = findBound(nums, target, true);
        if (first == -1) return {-1, -1};
        int last = findBound(nums, target, false);
        return {first, last};
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {5, 7, 7, 8, 8, 10}`, `target = 8`

- **`findBound(nums, 8, true)` (leftmost):**
  - `l = 0, r = 5`: `mid = 2` (`7 < 8`) $\rightarrow$ `l = 3`.
  - `l = 3, r = 5`: `mid = 4` (`8 == 8`) $\rightarrow$ `bound = 4`, `r = 3`.
  - `l = 3, r = 3`: `mid = 3` (`8 == 8`) $\rightarrow$ `bound = 3`, `r = 2` (loop ends) $\rightarrow$ returns `3`.
- **`findBound(nums, 8, false)` (rightmost):**
  - `l = 0, r = 5`: `mid = 2` (`7 < 8`) $\rightarrow$ `l = 3`.
  - `l = 3, r = 5`: `mid = 4` (`8 == 8`) $\rightarrow$ `bound = 4`, `l = 5`.
  - `l = 5, r = 5`: `mid = 5` (`10 > 8`) $\rightarrow$ `r = 4` (loop ends) $\rightarrow$ returns `4`.

**Final Output:** `{3, 4}`

### 4. Why This Works

Saving `bound = mid` before tightening `r = mid - 1` (or `l = mid + 1`) guarantees we never lose the last valid match if the remaining half contains no further copies of `target`.

### 5. Important Edge Cases & Follow-Ups

- **Empty array (`nums = {}`) or absent target:** `findBound` returns `-1`, short-circuiting to `{-1, -1}`.
- **Follow-up — C++ STL idiomatic equivalent:** `auto [lo, hi] = equal_range(nums.begin(), nums.end(), target);` (or `lower_bound` / `upper_bound`).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(\log n)$ | Executes at most two $O(\log n)$ binary searches. |
| **Space** | $O(1)$ | Uses only scalar index variables. |

> **Interview Pattern:** Duplicate Boundary Detection (`if (nums[mid] == target) { ans = mid; r = mid - 1; }`). Short-circuit after the left-bound search if `ans == -1`.
