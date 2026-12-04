---
title: Find Minimum in Rotated Sorted Array
order: 9
subsection: Binary Search
difficulty: Medium
leetcode: https://leetcode.com/problems/find-minimum-in-rotated-sorted-array/
tags: [dsa, cpp, binary-search, rotated-array]
---

# LeetCode 153 — Find Minimum in Rotated Sorted Array

**LeetCode:** [Find Minimum in Rotated Sorted Array](https://leetcode.com/problems/find-minimum-in-rotated-sorted-array/)

## Problem

An ascending array of `n` distinct integers was rotated between `1` and `n` times. Return the minimum element of this rotated array in $O(\log n)$ time.

**Example:**
```text
Input:  nums = {5, 6, 7, 1, 2, 3, 4}
Output: 1
Explanation: The original sorted array {1, 2, 3, 4, 5, 6, 7} was rotated 3 times.
```

---

## Optimal Approach: Compare `nums[mid]` Against Right Boundary `nums[high]`

### 1. Core Intuition

Compare `nums[mid]` with `nums[high]` (not `nums[low]`, because comparing with `nums[low]` behaves inconsistently when the array is unrotated!):
- If `nums[mid] > nums[high]`, the rotation drop (and therefore the minimum element) **must lie strictly to the right of `mid`**: set `low = mid + 1`.
- If `nums[mid] < nums[high]`, the segment `[mid, high]` is sorted ascending, so the minimum is either `nums[mid]` or to its left: set `high = mid`.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int findMin(vector<int>& nums) {
        int low = 0;
        int high = static_cast<int>(nums.size()) - 1;

        while (low < high) {
            int mid = low + (high - low) / 2;

            if (nums[mid] > nums[high]) {
                // Pivot drop is strictly inside [mid + 1, high]
                low = mid + 1;
            } else {
                // [mid, high] is sorted; minimum is at mid or to its left
                high = mid;
            }
        }

        return nums[low];
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {5, 6, 7, 1, 2, 3, 4}`

- **Step 1:** `low = 0, high = 6` $\rightarrow$ `mid = 3` (`nums[3] = 1`).
  - `nums[3] (1) > nums[6] (4)` is `false` $\rightarrow$ `high = 3`.
- **Step 2:** `low = 0, high = 3` $\rightarrow$ `mid = 1` (`nums[1] = 6`).
  - `nums[1] (6) > nums[3] (1)` is `true` $\rightarrow$ `low = 2`.
- **Step 3:** `low = 2, high = 3` $\rightarrow$ `mid = 2` (`nums[2] = 7`).
  - `nums[2] (7) > nums[3] (1)` is `true` $\rightarrow$ `low = 3`.
- **Termination:** `low == high == 3` $\rightarrow$ return `nums[3] = 1`.

### 4. Why This Works

Whether the array is rotated or completely unrotated, the minimum element is the unique index `p` where `nums[p] <= nums[high]` and all elements before `p` are `> nums[high]`. Thus `nums[mid] > nums[high]` defines a clean `TTT...FFF` predicate whose transition point is `p`.

### 5. Important Edge Cases

- **Unrotated array (`{1, 2, 3, 4}`):** `nums[mid] < nums[high]` on every step, shrinking `high` down to `0` and returning `nums[0] = 1`.
- **Single-element array (`{9}`):** `low == high == 0`, returns `9` immediately.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(\log n)$ | Standard binary search halving `[low, high)` each step. |
| **Space** | $O(1)$ | Constant variables `low`, `high`, `mid`. |

&gt; **Interview Pattern:** Inflection Point via Right-Endpoint Comparison (`nums[mid] > nums[high]`). Comparing against `nums[high]` handles both rotated and unrotated arrays uniformly without special cases.
