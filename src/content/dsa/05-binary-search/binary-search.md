---
title: Binary Search
order: 1
subsection: Binary Search
difficulty: Easy
leetcode: https://leetcode.com/problems/binary-search/
tags: [dsa, cpp, binary-search, array]
---

# LeetCode 704 — Binary Search

**LeetCode:** [Binary Search](https://leetcode.com/problems/binary-search/)

## Problem

Given a sorted ascending array of distinct integers `nums` and an integer `target`, return the 0-based index of `target` if it is present in `nums`; otherwise, return `-1`. Your solution must run in $O(\log n)$ time.

**Example:**
```text
Input:  nums = {-4, 0, 3, 7, 11, 19}, target = 7
Output: 3
Explanation: 7 is located at index 3.
```

---

## Optimal Approach: Classic Closed-Interval Binary Search (`[low, high]`)

### 1. Core Intuition

Because `nums` is strictly sorted in ascending order, comparing the middle element `nums[mid]` against `target` eliminates half of the remaining search range in a single step:
- If `nums[mid] == target`, return `mid`.
- If `nums[mid] < target`, `target` cannot lie in `[low, mid]`, so move `low = mid + 1`.
- If `nums[mid] > target`, `target` cannot lie in `[mid, high]`, so move `high = mid - 1`.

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

            if (nums[mid] == target) {
                return mid;
            } else if (nums[mid] < target) {
                low = mid + 1;
            } else {
                high = mid - 1;
            }
        }

        return -1;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {-4, 0, 3, 7, 11, 19}`, `target = 7`

- **Step 1:** `low = 0, high = 5` $\rightarrow$ `mid = 0 + (5 - 0) / 2 = 2`.
  - `nums[2] = 3 < 7` $\rightarrow$ search right half: `low = 3`.
- **Step 2:** `low = 3, high = 5` $\rightarrow$ `mid = 3 + (5 - 3) / 2 = 4`.
  - `nums[4] = 11 > 7` $\rightarrow$ search left half: `high = 3`.
- **Step 3:** `low = 3, high = 3` $\rightarrow$ `mid = 3 + (3 - 3) / 2 = 3`.
  - `nums[3] = 7 == 7` $\rightarrow$ return `3`.

### 4. Why This Works

The closed interval `[low, high]` maintains the invariant that if `target` exists in `nums`, it must lie inside `[low, high]`. Each step shrinks `high - low + 1` by at least half until either `target` is found or `low > high` (empty interval).

### 5. Important Edge Cases

- **32-bit midpoint overflow:** Always compute `low + (high - low) / 2` instead of `(low + high) / 2`.
- **Target outside array bounds:** `target < nums[0]` shrinks `high` to `-1`; `target > nums[n - 1]` advances `low` to `n`; both exit cleanly and return `-1`.
- **Single-element array:** `nums = {5}, target = 5` $\rightarrow$ `low == high == 0`, checks `mid = 0` because the loop condition is `low <= high`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(\log n)$ | Search interval size halves on every iteration. |
| **Space** | $O(1)$ | Iterative implementation uses only three integer variables. |

&gt; **Interview Pattern:** Template 1 — Closed-Interval Exact Match (`low <= high`). Use this whenever checking for exact equality and returning `-1` if absent.
