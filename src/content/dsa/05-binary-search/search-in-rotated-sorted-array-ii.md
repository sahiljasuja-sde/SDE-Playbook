---
title: Search in Rotated Sorted Array II
order: 8
subsection: Binary Search
difficulty: Medium
leetcode: https://leetcode.com/problems/search-in-rotated-sorted-array-ii/
tags: [dsa, cpp, binary-search, rotated-array, duplicates]
---

# LeetCode 81 — Search in Rotated Sorted Array II

**LeetCode:** [Search in Rotated Sorted Array II](https://leetcode.com/problems/search-in-rotated-sorted-array-ii/)

## Problem

A non-decreasing integer array `nums` (which **may contain duplicates**) was rotated at an unknown pivot. Given `nums` and `target`, return `true` if `target` is in `nums`, or `false` otherwise.

**Example:**
```text
Input:  nums = {2, 5, 6, 0, 0, 1, 2}, target = 0
Output: true
Explanation: 0 appears in the rotated array.
```

---

## Optimal Approach: Sorted-Half Binary Search with Duplicate Trimming

### 1. Core Intuition

When duplicates exist, `nums[low] == nums[mid] == nums[high]` creates an ambiguity—for example, in `{1, 0, 1, 1, 1}` vs `{1, 1, 1, 0, 1}`, both endpoints and `mid` equal `1`, making it impossible to tell which half contains the pivot.

Since we already checked `nums[mid] != target`, neither `nums[low]` nor `nums[high]` can equal `target`. Therefore, when `nums[low] == nums[mid] && nums[mid] == nums[high]`, safely shrink both boundaries (`++low; --high;`) to break the tie; otherwise, proceed with standard sorted-half branching.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    bool search(vector<int>& nums, int target) {
        int low = 0;
        int high = static_cast<int>(nums.size()) - 1;

        while (low <= high) {
            int mid = low + (high - low) / 2;
            if (nums[mid] == target) return true;

            // Ambiguous endpoints due to duplicates: shrink both ends
            if (nums[low] == nums[mid] && nums[mid] == nums[high]) {
                ++low;
                --high;
            } else if (nums[low] <= nums[mid]) {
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

        return false;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 0, 1, 1, 1}`, `target = 0`

- **Step 1:** `low = 0, high = 4` $\rightarrow$ `mid = 2` (`nums[2] = 1 != 0`).
  - `nums[0] == nums[2] == nums[4] == 1` $\rightarrow$ trim both ends: `low = 1, high = 3`.
- **Step 2:** `low = 1, high = 3` $\rightarrow$ `mid = 2` (`nums[2] = 1 != 0`).
  - `nums[1] (0) <= nums[2] (1)` $\rightarrow$ left half `[1..2]` (`{0, 1}`) is sorted.
  - `0 <= 0 < 1` is `true` $\rightarrow$ `high = 1`.
- **Step 3:** `low = 1, high = 1` $\rightarrow$ `mid = 1` (`nums[1] = 0 == target`) $\rightarrow$ return `true`.

### 4. Why This Works

Once `nums[low] == nums[mid] == nums[high]` is eliminated, at least one endpoint differs from `nums[mid]`, guaranteeing that `nums[low] <= nums[mid]` accurately identifies whether `[low, mid]` is monotonically non-decreasing.

### 5. Important Edge Cases

- **All identical elements except one:** `nums = {2, 2, 2, 3, 2, 2}, target = 3` $\rightarrow$ degrades gracefully to $O(n)$ steps without skipping `3`.
- **Target not present in all-equal array:** `nums = {2, 2, 2}, target = 5` $\rightarrow$ trims down until `low > high` and returns `false`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(\log n)$ average, $O(n)$ worst case | Worst case occurs when almost all elements are identical (e.g., `{1, 1, ..., 1, 0, 1}`). |
| **Space** | $O(1)$ | Constant pointer variables. |

&gt; **Interview Pattern:** Duplicate Tie-Breaking in Rotated Arrays. When `nums[low] == nums[mid] == nums[high]` hides which half is sorted, step `++low` and `--high` (after confirming `nums[mid] != target`) to restore monotonicity.
