---
title: Find Minimum in Rotated Sorted Array II
order: 10
subsection: Binary Search
difficulty: Hard
leetcode: https://leetcode.com/problems/find-minimum-in-rotated-sorted-array-ii/
tags: [dsa, cpp, binary-search, rotated-array, duplicates]
---

# LeetCode 154 — Find Minimum in Rotated Sorted Array II

**LeetCode:** [Find Minimum in Rotated Sorted Array II](https://leetcode.com/problems/find-minimum-in-rotated-sorted-array-ii/)

## Problem

A non-decreasing array of `n` integers that **may contain duplicates** was rotated between `1` and `n` times. Return the minimum element in the array.

**Example:**
```text
Input:  nums = {3, 3, 1, 3}
Output: 1
Explanation: Duplicates appear on both sides of the rotation pivot 1.
```

---

## Optimal Approach: Right-Boundary Comparison with `--high` Tie-Breaker

### 1. Core Intuition

Extend **Find Minimum in Rotated Sorted Array** to handle three cases when comparing `nums[mid]` with `nums[high]`:
1. `nums[mid] > nums[high]`: Minimum is strictly to the right of `mid` $\rightarrow$ `low = mid + 1`.
2. `nums[mid] < nums[high]`: `[mid, high]` is non-decreasing, so minimum is at or left of `mid` $\rightarrow$ `high = mid`.
3. `nums[mid] == nums[high]`: We cannot tell whether the minimum lies in `[low, mid)` or `(mid, high)`, **but** because `nums[mid]` equals `nums[high]`, dropping `nums[high]` (`--high`) cannot discard the sole copy of the minimum!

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
                low = mid + 1;
            } else if (nums[mid] < nums[high]) {
                high = mid;
            } else {
                // nums[mid] == nums[high]: safely discard duplicate at high
                --high;
            }
        }

        return nums[low];
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {3, 3, 1, 3}`

- **Step 1:** `low = 0, high = 3` $\rightarrow$ `mid = 1` (`nums[1] = 3`).
  - `nums[1] == nums[3] == 3` $\rightarrow$ `--high` (`high = 2`).
- **Step 2:** `low = 0, high = 2` $\rightarrow$ `mid = 1` (`nums[1] = 3`).
  - `nums[1] (3) > nums[2] (1)` $\rightarrow$ `low = 2`.
- **Termination:** `low == high == 2` $\rightarrow$ return `nums[2] = 1`.

### 4. Why This Works

In every branch, the minimum element remains inside `[low, high]`: even if `nums[high]` happened to equal the minimum value, `nums[mid]` (with `mid < high`) still preserves an identical copy inside `[low, high - 1]`.

### 5. Important Edge Cases

- **Minimum sits at `high`:** `nums = {2, 2, 2, 0, 2}` vs `nums = {2, 2, 2, 2, 0}` $\rightarrow$ in `{2, 2, 2, 2, 0}`, `nums[mid] > nums[high]` immediately jumps `low` right; in `{2, 0, 2, 2, 2}`, `--high` shrinks `high` until `nums[mid] < nums[high]`.
- **All elements identical (`{4, 4, 4, 4}`):** Decrements `high` `n - 1` times and returns `4`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(\log n)$ average, $O(n)$ worst case | Worst case occurs when all elements are equal (`--high` runs $n - 1$ times). |
| **Space** | $O(1)$ | Constant scalar pointers. |

&gt; **Interview Pattern:** Safe Boundary Contraction on Duplicates. When `nums[mid] == nums[high]`, `mid < high` guarantees a backup copy of `nums[high]` already exists at `mid`, making `--high` provably lossless.
