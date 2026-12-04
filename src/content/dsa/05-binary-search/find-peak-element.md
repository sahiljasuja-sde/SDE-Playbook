---
title: Find Peak Element
order: 25
subsection: Binary Search
difficulty: Medium
leetcode: https://leetcode.com/problems/find-peak-element/
tags: [dsa, cpp, binary-search, peak-finding, array]
---

# LeetCode 162 — Find Peak Element

**LeetCode:** [Find Peak Element](https://leetcode.com/problems/find-peak-element/)

## Problem

A **peak element** is an element that is strictly greater than its neighbors. Given a 0-indexed integer array `nums` where `nums[i] != nums[i + 1]` for all valid `i`, find any peak element and return its index. Imagine `nums[-1] = nums[n] = -∞`. Must run in $O(\log n)$ time.

**Example:**
```text
Input:  nums = {1, 2, 1, 3, 5, 6, 4}
Output: 5
Explanation: Index 5 has value 6 (strictly greater than 5 and 4); index 1 (value 2) is also a valid peak.
```

---

## Optimal Approach: Local Gradient Ascent via Binary Search

### 1. Core Intuition

Even though `nums` is **not sorted** and can have multiple peaks, comparing `nums[mid]` with `nums[mid + 1]` always guarantees a peak exists in the upward direction:
- **If `nums[mid] < nums[mid + 1]` (rising slope):** Either the array keeps rising all the way to `n - 1` (which is a peak since `nums[n] = -∞`), or it drops somewhere in `[mid + 1, n - 1]`, creating a peak there. Thus `[mid + 1, high]` **must** contain a peak (`low = mid + 1`).
- **If `nums[mid] > nums[mid + 1]` (falling slope):** By symmetry with `nums[-1] = -∞`, `[low, mid]` **must** contain a peak (`high = mid`).

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int findPeakElement(vector<int>& nums) {
        int low = 0;
        int high = static_cast<int>(nums.size()) - 1;

        while (low < high) {
            int mid = low + (high - low) / 2;

            if (nums[mid] < nums[mid + 1]) {
                low = mid + 1;
            } else {
                high = mid;
            }
        }

        return low;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 2, 1, 3, 5, 6, 4}` (`n = 7`)

- **Step 1:** `low = 0, high = 6` $\rightarrow$ `mid = 3` (`nums[3] = 3`).
  - `nums[3] (3) < nums[4] (5)` $\rightarrow$ rising slope, move right: `low = 4`.
- **Step 2:** `low = 4, high = 6` $\rightarrow$ `mid = 5` (`nums[5] = 6`).
  - `nums[5] (6) < nums[6] (4)` is `false` $\rightarrow$ falling slope, move left/keep `mid`: `high = 5`.
- **Step 3:** `low = 4, high = 5` $\rightarrow$ `mid = 4` (`nums[4] = 5`).
  - `nums[4] (5) < nums[5] (6)` $\rightarrow$ `low = 5`.
- **Termination:** `low == high == 5` $\rightarrow$ return `5`.

### 4. Why This Works

Invariant: `nums[low - 1] < nums[low]` and `nums[high] > nums[high + 1]` hold at every step (with virtual `-∞` boundaries at `-1` and `n`), so when `low == high`, `nums[low]` is strictly greater than both neighbors.

### 5. Important Edge Cases

- **Strictly increasing or strictly decreasing array:** `nums = {1, 2, 3, 4}` converges to `3`; `nums = {4, 3, 2, 1}` converges to `0`.
- **Single-element array (`{10}`):** `low == high == 0`, returns `0`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(\log n)$ | Eliminates half of the search range on every step. |
| **Space** | $O(1)$ | Constant scalar pointers. |

&gt; **Interview Pattern:** Binary Search on Unsorted Arrays via Local Slope. Binary search does **not** require global sortedness—only a local invariant that guarantees the target exists in the retained half.
