---
title: Move Zeroes
order: 9
subsection: Two Pointers
difficulty: Easy
tags: [dsa, cpp, two-pointers, array]
---

# LeetCode 283 — Move Zeroes

**LeetCode:** [#283 Move Zeroes](https://leetcode.com/problems/move-zeroes/) · Easy

## Problem

Given an integer array `nums`, move all `0`s to the end of it while maintaining the relative order of the non-zero elements. Note that you must do this **in-place** without making a copy of the array.

**Example:**
```text
Input:  nums = {0, 1, 0, 3, 12}
Output: {1, 3, 12, 0, 0}
```

---

## Optimal Approach: Partitioning Read/Write Two Pointers

### 1. Core Intuition

Maintain `slow` as the boundary index where the next non-zero element belongs:
- Everything strictly to the left of `slow` (`nums[0..slow-1]`) is non-zero in its original relative order.
- Everything between `slow` and `fast - 1` (`nums[slow..fast-1]`) consists solely of zeroes.

As `fast` scans from `0` to `n - 1`, whenever `nums[fast] != 0`, swapping `nums[slow]` and `nums[fast]` places the non-zero element into its final position and pushes the zero at `nums[slow]` rightward.

### 2. Optimal C++ Solution

```cpp
#include <utility>
#include <vector>
using namespace std;

class Solution {
public:
    void moveZeroes(vector<int>& nums) {
        int slow = 0;  // Next write position for a non-zero element

        for (int fast = 0; fast < static_cast<int>(nums.size()); ++fast) {
            if (nums[fast] != 0) {
                if (slow != fast) {
                    swap(nums[slow], nums[fast]);
                }
                ++slow;
            }
        }
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {0, 1, 0, 3, 12}`  
**Initially:** `slow = 0`

- **`fast = 0` (`nums[0] = 0`):** zero $\rightarrow$ skip. `slow = 0`.
- **`fast = 1` (`nums[1] = 1`):** non-zero $\rightarrow$ swap `nums[0]` and `nums[1]` $\rightarrow$ `{1, 0, 0, 3, 12}`, `slow = 1`.
- **`fast = 2` (`nums[2] = 0`):** zero $\rightarrow$ skip. `slow = 1`.
- **`fast = 3` (`nums[3] = 3`):** non-zero $\rightarrow$ swap `nums[1]` and `nums[3]` $\rightarrow$ `{1, 3, 0, 0, 12}`, `slow = 2`.
- **`fast = 4` (`nums[4] = 12`):** non-zero $\rightarrow$ swap `nums[2]` and `nums[4]` $\rightarrow$ `{1, 3, 12, 0, 0}`, `slow = 3`.

**Final Array:** `{1, 3, 12, 0, 0}`

### 4. Why This Works

Because `fast` visits non-zero elements strictly in left-to-right order and appends them sequentially to `nums[0..slow-1]`, relative order is preserved. Every zero encountered before `fast` is either skipped (remaining in `[slow, fast]`) or swapped rightward into `fast`, so all zeroes end up in `nums[slow..n-1]`.

### 5. Important Edge Cases

- **No zeroes at all:** `nums = {4, 2, 7}` $\rightarrow$ `slow == fast` at every step; guarding `if (slow != fast)` avoids redundant self-swaps and cuts memory writes to zero.
- **All zeroes:** `nums = {0, 0, 0}` $\rightarrow$ `slow` stays `0`, array stays unchanged.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass; total swaps equal the number of non-zero elements preceded by at least one zero. |
| **Space** | $O(1)$ | In-place swaps with two integer indices. |

&gt; **Interview Pattern:** Stable In-Place Partitioning. Swapping qualifying elements to a `slow` boundary preserves relative order of kept elements while pushing rejected elements to the tail.
