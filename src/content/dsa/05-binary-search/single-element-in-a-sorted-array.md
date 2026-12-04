---
title: Single Element in a Sorted Array
order: 13
subsection: Binary Search
difficulty: Medium
leetcode: https://leetcode.com/problems/single-element-in-a-sorted-array/
tags: [dsa, cpp, binary-search, bit-manipulation, parity]
---

# LeetCode 540 — Single Element in a Sorted Array

**LeetCode:** [Single Element in a Sorted Array](https://leetcode.com/problems/single-element-in-a-sorted-array/)

## Problem

You are given a sorted integer array where every element appears **exactly twice**, except for a single element that appears **only once**. Return that unique element in $O(\log n)$ time and $O(1)$ space.

**Example:**
```text
Input:  nums = {1, 1, 2, 3, 3, 4, 4, 8, 8}
Output: 2
Explanation: Every pair before 2 starts at an even index; every pair after 2 starts at an odd index.
```

---

## Optimal Approach: Index-Parity Binary Search (`mid ^ 1`)

### 1. Core Intuition

Observe the index parity of pairs before and after the single element:
- **Before the single element:** Every pair starts at an **even** index and ends at an **odd** index: `(0, 1), (2, 3), ...`
- **After the single element:** The single element shifts every subsequent pair by 1, so pairs start at an **odd** index and end at an **even** index: `(3, 4), (5, 6), ...`

Using bitwise XOR `mid ^ 1`:
- If `mid` is **even**, `mid ^ 1 == mid + 1` (its right partner in an unshifted pair).
- If `mid` is **odd**, `mid ^ 1 == mid - 1` (its left partner in an unshifted pair).

Therefore, `nums[mid] == nums[mid ^ 1]` holds **if and only if `mid` is strictly to the left of the single element**!

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int singleNonDuplicate(vector<int>& nums) {
        int low = 0;
        int high = static_cast<int>(nums.size()) - 1;

        while (low < high) {
            int mid = low + (high - low) / 2;

            // Before the single element, even index pairs with odd index (mid ^ 1)
            if (nums[mid] == nums[mid ^ 1]) {
                low = mid + 1;
            } else {
                high = mid;
            }
        }

        return nums[low];
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 1, 2, 3, 3, 4, 4, 8, 8}` (`n = 9`)

- **Step 1:** `low = 0, high = 8` $\rightarrow$ `mid = 4` (even, `mid ^ 1 = 5`).
  - `nums[4] (3) == nums[5] (4)` is `false` $\rightarrow$ single element is at or before `4`: `high = 4`.
- **Step 2:** `low = 0, high = 4` $\rightarrow$ `mid = 2` (even, `mid ^ 1 = 3`).
  - `nums[2] (2) == nums[3] (3)` is `false` $\rightarrow$ `high = 2`.
- **Step 3:** `low = 0, high = 2` $\rightarrow$ `mid = 1` (odd, `mid ^ 1 = 0`).
  - `nums[1] (1) == nums[0] (1)` is `true` $\rightarrow$ `low = 2`.
- **Termination:** `low == high == 2` $\rightarrow$ return `nums[2] = 2`.

### 4. Why This Works

Because `low < high` ensures `mid < high <= n - 1`, `mid ^ 1` is always within `[0, n - 1]` (even when `mid` is even, `mid + 1 <= high`). The boolean condition `nums[mid] == nums[mid ^ 1]` transitions once from `true` to `false` precisely at the single element's index.

### 5. Important Edge Cases

- **Single element at index `0`:** `nums = {1, 2, 2}` $\rightarrow$ `mid = 1`, `nums[1] != nums[0]`, sets `high = 1`, then `mid = 0`, `nums[0] != nums[1]`, sets `high = 0`, returns `1`.
- **Single element at the very end (`n - 1`):** `nums = {1, 1, 2}` $\rightarrow$ `mid = 1`, `nums[1] == nums[0]`, sets `low = 2`, returns `2`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(\log n)$ | Halves search space on each iteration. |
| **Space** | $O(1)$ | Constant integer pointers. |

&gt; **Interview Pattern:** Index-Parity Trick (`mid ^ 1`). `mid ^ 1` flips the least significant bit, cleanly mapping even $\leftrightarrow$ odd pair neighbors without `if (mid % 2 == 0)` branching.
