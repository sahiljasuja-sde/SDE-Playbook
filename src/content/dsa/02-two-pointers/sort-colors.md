---
title: Sort Colors
order: 14
subsection: Two Pointers
difficulty: Medium
tags: [dsa, cpp, two-pointers, partitioning, array]
---

# LeetCode 75 — Sort Colors

**LeetCode:** [#75 Sort Colors](https://leetcode.com/problems/sort-colors/) · Medium

## Problem

Given an array `nums` with `n` objects colored red (`0`), white (`1`), or blue (`2`), sort them **in-place** so that objects of the same color are adjacent, with the colors in the order red (`0`), white (`1`), and blue (`2`).

You must solve this without using the library's sort function, ideally in a single pass with $O(1)$ space.

**Example:**
```text
Input:  nums = {2, 0, 2, 1, 1, 0}
Output: {0, 0, 1, 1, 2, 2}
```

---

## Optimal Approach: Dutch National Flag (Three-Way Two Pointers)

### 1. Core Intuition

Partition the array into four contiguous regions maintained by three pointers (`low`, `mid`, `high`):
1. `nums[0 .. low - 1]` $\rightarrow$ all **`0`s** (confirmed red)
2. `nums[low .. mid - 1]` $\rightarrow$ all **`1`s** (confirmed white)
3. `nums[mid .. high]` $\rightarrow$ **unclassified** elements
4. `nums[high + 1 .. n - 1]` $\rightarrow$ all **`2`s** (confirmed blue)

At each step, inspect `nums[mid]`:
- If `nums[mid] == 0`: swap `nums[low]` and `nums[mid]`, then increment **both** `low` and `mid` (the element coming from `low` is guaranteed to be `1` since `low <= mid`).
- If `nums[mid] == 1`: it is already in the middle region, so just increment `mid`.
- If `nums[mid] == 2`: swap `nums[mid]` and `nums[high]`, then decrement **only** `high`—do **not** increment `mid` because the value swapped in from `high` has not been inspected yet!

### 2. Optimal C++ Solution

```cpp
#include <utility>
#include <vector>
using namespace std;

class Solution {
public:
    void sortColors(vector<int>& nums) {
        int low = 0;
        int mid = 0;
        int high = static_cast<int>(nums.size()) - 1;

        while (mid <= high) {
            if (nums[mid] == 0) {
                swap(nums[low], nums[mid]);
                ++low;
                ++mid;
            } else if (nums[mid] == 1) {
                ++mid;
            } else {  // nums[mid] == 2
                swap(nums[mid], nums[high]);
                --high;
            }
        }
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {2, 0, 2, 1, 1, 0}`  
**Initially:** `low = 0, mid = 0, high = 5`

- **Step 1:** `mid = 0 (2)` $\rightarrow$ swap `(mid=0, high=5)` $\rightarrow$ `{0, 0, 2, 1, 1, 2}`, `high = 4` (`mid` stays `0`).
- **Step 2:** `mid = 0 (0)` $\rightarrow$ swap `(low=0, mid=0)` $\rightarrow$ `{0, 0, 2, 1, 1, 2}`, `low = 1, mid = 1`.
- **Step 3:** `mid = 1 (0)` $\rightarrow$ swap `(low=1, mid=1)` $\rightarrow$ `{0, 0, 2, 1, 1, 2}`, `low = 2, mid = 2`.
- **Step 4:** `mid = 2 (2)` $\rightarrow$ swap `(mid=2, high=4)` $\rightarrow$ `{0, 0, 1, 1, 2, 2}`, `high = 3` (`mid` stays `2`).
- **Step 5:** `mid = 2 (1)` $\rightarrow$ `++mid` (`mid = 3`).
- **Step 6:** `mid = 3 (1)` $\rightarrow$ `++mid` (`mid = 4`).
- `mid (4) > high (3)` $\rightarrow$ loop terminates.

**Final Array:** `{0, 0, 1, 1, 2, 2}`

### 4. Why This Works

Every iteration strictly reduces the size of the unclassified window `high - mid + 1` by $1$ (either `mid` increases by $1$ or `high` decreases by $1$), guaranteeing termination in at most $n$ steps while preserving all four region invariants.

### 5. Important Edge Cases

- **Why `mid <= high` (not `mid < high`):** When `mid == high`, `nums[mid]` is the final unclassified element; if it is `0`, it must still be swapped into `low`.
- **Single color array:** `nums = {2, 2, 2}` $\rightarrow$ `high` decrements down to `-1` while `mid` stays `0`; terminates cleanly.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single pass where `high - mid` decreases by 1 on every iteration. |
| **Space** | $O(1)$ | In-place swaps using three integer pointers (`low`, `mid`, `high`). |

&gt; **Interview Pattern:** Dutch National Flag 3-Way Partition. Whenever elements fall into three categories (`< pivot`, `== pivot`, `> pivot`), maintain `low`, `mid`, and `high` boundaries—and never advance `mid` after swapping with `high`.
