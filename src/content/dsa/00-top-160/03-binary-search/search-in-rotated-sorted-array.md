---
title: Search in Rotated Sorted Array
order: 28
subsection: "Binary Search"
difficulty: Medium
leetcode: https://leetcode.com/problems/search-in-rotated-sorted-array/
tags: [dsa, cpp, faang-160, binary-search, arrays]
---

# LeetCode 33 — Search in Rotated Sorted Array

**LeetCode:** [Search in Rotated Sorted Array](https://leetcode.com/problems/search-in-rotated-sorted-array/)

## Problem

An integer array `nums` sorted in ascending order (with **distinct** values) is rotated at an unknown pivot index $k$. Given `nums` after rotation and an integer `target`, return the index of `target` if it is in `nums`, or `-1` if it is not in `nums`, in **$O(\log n)$ runtime**.

**Example:**
```text
Input:  nums = {4, 5, 6, 7, 0, 1, 2}, target = 0
Output: 4
Explanation: At every midpoint, at least one half [l..mid] or [mid..r] is strictly sorted.
```

---

## Optimal Approach: Sorted-Half Identification Binary Search

### 1. Core Intuition

When a rotated sorted array is split at `mid`, the single rotation pivot falls into **at most one** half—meaning **at least one half is guaranteed to be strictly sorted**:
1. If `nums[l] <= nums[mid]`, the **left half `[l..mid]`** is sorted:
   - If `nums[l] <= target && target < nums[mid]`, `target` lies inside this sorted range $\rightarrow$ `r = mid - 1`.
   - Otherwise `target` must be in the right half $\rightarrow$ `l = mid + 1`.
2. Else (`nums[l] > nums[mid]`), the **right half `[mid..r]`** is sorted:
   - If `nums[mid] < target && target <= nums[r]`, `target` lies inside this sorted range $\rightarrow$ `l = mid + 1`.
   - Otherwise `target` must be in the left half $\rightarrow$ `r = mid - 1`.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int search(vector<int>& nums, int target) {
        int l = 0;
        int r = static_cast<int>(nums.size()) - 1;

        while (l <= r) {
            int mid = l + (r - l) / 2;
            if (nums[mid] == target) {
                return mid;
            }

            if (nums[l] <= nums[mid]) {
                if (nums[l] <= target && target < nums[mid]) {
                    r = mid - 1;
                } else {
                    l = mid + 1;
                }
            } else {
                if (nums[mid] < target && target <= nums[r]) {
                    l = mid + 1;
                } else {
                    r = mid - 1;
                }
            }
        }

        return -1;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {4, 5, 6, 7, 0, 1, 2}`, `target = 0`

- `l = 0, r = 6`: `mid = 3` (`nums[3] = 7`). Left half `[4..7]` is sorted (`4 <= 7`), `0` not in `[4, 7)` $\rightarrow$ `l = 4`.
- `l = 4, r = 6`: `mid = 5` (`nums[5] = 1`). Left half `[0..1]` is sorted (`0 <= 1`), `0` in `[0, 1)` $\rightarrow$ `r = 4`.
- `l = 4, r = 4`: `mid = 4` (`nums[4] = 0 == target`) $\rightarrow$ returns `4`.

**Final Output:** `4`

### 4. Why This Works

Checking `nums[l] <= nums[mid]` (using `<=` rather than `<`) handles the two-element case where `l == mid` cleanly, ensuring the sorted half's endpoints give a definitive range test.

### 5. Important Edge Cases & Follow-Ups

- **Unrotated array (`{1, 2, 3, 4, 5}`):** `nums[l] <= nums[mid]` is always true and behaves identically to standard binary search.
- **Follow-up — Duplicates allowed (LC 81):** When `nums[l] == nums[mid] && nums[mid] == nums[r]`, we cannot tell which half is sorted—shrink both ends (`++l; --r;`), degrading worst-case complexity to $O(n)$.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(\log n)$ | Discards half of the search range on every iteration. |
| **Space** | $O(1)$ | Uses only scalar indices. |

> **Interview Pattern:** Sorted-Half Range Check (`if (nums[l] <= nums[mid])`). Always verify membership against the **guaranteed sorted half**, not the unsorted half containing the pivot.
