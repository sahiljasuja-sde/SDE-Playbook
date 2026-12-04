---
title: Search Insert Position
order: 2
subsection: Binary Search
difficulty: Easy
leetcode: https://leetcode.com/problems/search-insert-position/
tags: [dsa, cpp, binary-search, lower-bound, array]
---

# LeetCode 35 — Search Insert Position

**LeetCode:** [Search Insert Position](https://leetcode.com/problems/search-insert-position/)

## Problem

Given a sorted ascending array of distinct integers `nums` and a `target` value, return the index where `target` is located, or if it is absent, the index where it should be inserted to preserve sorted order. Must run in $O(\log n)$ time.

**Example:**
```text
Input:  nums = {2, 5, 8, 12}, target = 6
Output: 2
Explanation: 6 is not in the array and belongs at index 2 (between 5 and 8).
```

---

## Optimal Approach: Half-Open Lower Bound (`[low, high)`)

### 1. Core Intuition

The insertion index of `target` is by definition the **first index `i` where `nums[i] >= target`** (or `nums.size()` if all elements are smaller than `target`).

Using a half-open search range `[low, high)` initialized to `[0, n]`:
- If `nums[mid] >= target`, `mid` could be the answer, so keep it in the search space: `high = mid`.
- Otherwise (`nums[mid] < target`), `mid` and everything before it are too small: `low = mid + 1`.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int searchInsert(vector<int>& nums, int target) {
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
};
```

### 3. Detailed Dry Run

**Input:** `nums = {2, 5, 8, 12}`, `target = 6` (`n = 4`)

- **Step 1:** `low = 0, high = 4` $\rightarrow$ `mid = 2`.
  - `nums[2] = 8 >= 6` $\rightarrow$ `high = 2`.
- **Step 2:** `low = 0, high = 2` $\rightarrow$ `mid = 1`.
  - `nums[1] = 5 < 6` $\rightarrow$ `low = 2`.
- **Termination:** `low == high == 2` $\rightarrow$ return `2`.

### 4. Why This Works

Setting `high = nums.size()` allows `low` to converge to `n` naturally when `target` is greater than every element in `nums`. Because `mid` is strictly less than `high` whenever `low < high`, both `high = mid` and `low = mid + 1` strictly reduce `high - low` on every iteration.

### 5. Important Edge Cases

- **Insert at front (`target <= nums[0]`):** `high` converges to `0`, returning `0`.
- **Insert at back (`target > nums[n - 1]`):** `low` advances all the way to `n`, returning `n`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(\log n)$ | Half-open range `[low, high)` halves on each step. |
| **Space** | $O(1)$ | Constant scalar pointers. |

&gt; **Interview Pattern:** Template 2 — Lower Bound (`first index with nums[i] >= target`). Always initialize `high = n` when the answer can be "insert past the end."
