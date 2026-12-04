---
title: Single Element in a Sorted Array
order: 30
subsection: "Binary Search"
difficulty: Medium
leetcode: https://leetcode.com/problems/single-element-in-a-sorted-array/
tags: [dsa, cpp, faang-160, binary-search, arrays]
---

# LeetCode 540 — Single Element in a Sorted Array

**LeetCode:** [Single Element in a Sorted Array](https://leetcode.com/problems/single-element-in-a-sorted-array/)

## Problem

You are given a sorted array consisting of only integers where every element appears **exactly twice**, except for **one element** which appears **exactly once**. Return the single element that appears only once in **$O(\log n)$ time** and **$O(1)$ space**.

**Example:**
```text
Input:  nums = {1, 1, 2, 3, 3, 4, 4, 8, 8}
Output: 2
Explanation: Pairs start at even indices before the single element and shift to odd indices afterward.
```

---

## Optimal Approach: Even-Index Pair Parity Binary Search

### 1. Core Intuition

Before the single element, every duplicate pair occupies `(even, odd)` indices `(0, 1), (2, 3), ...`. The lone element inserts a 1-element shift, flipping all subsequent pairs to `(odd, even)`:
1. Binary search on `[l, r]` (`while (l < r)`).
2. Snap `mid` to an **even** index: `if (mid % 2 == 1) --mid;`.
3. Compare `nums[mid]` with `nums[mid + 1]`:
   - If `nums[mid] == nums[mid + 1]`, the pair at `(mid, mid + 1)` is intact—the single element lies strictly to the right (`l = mid + 2`).
   - Otherwise, parity has already broken at or before `mid`—the single element lies at or to the left (`r = mid`).

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int singleNonDuplicate(vector<int>& nums) {
        int l = 0;
        int r = static_cast<int>(nums.size()) - 1;

        while (l < r) {
            int mid = l + (r - l) / 2;
            if (mid % 2 == 1) {
                --mid;
            }

            if (nums[mid] == nums[mid + 1]) {
                l = mid + 2;
            } else {
                r = mid;
            }
        }

        return nums[l];
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 1, 2, 3, 3, 4, 4, 8, 8}` (`n = 9`)

- `l = 0, r = 8`: `mid = 4` (even). `nums[4] = 3 != nums[5] = 4` $\rightarrow$ `r = 4`.
- `l = 0, r = 4`: `mid = 2` (even). `nums[2] = 2 != nums[3] = 3` $\rightarrow$ `r = 2`.
- `l = 0, r = 2`: `mid = 1` (odd $\rightarrow$ snapped to `0`). `nums[0] = 1 == nums[1] = 1` $\rightarrow$ `l = 2`.
- Loop ends (`l == r == 2`) $\rightarrow$ returns `nums[2] = 2`.

**Final Output:** `2`

### 4. Why This Works

Snapping `mid` down to an even index guarantees `mid + 1 <= r` whenever `l < r` (since `n` is always odd and `r` starts even and stays even), eliminating out-of-bounds checks.

### 5. Important Edge Cases & Follow-Ups

- **Single-element array (`nums = {7}`):** `l = r = 0` skips the loop and returns `7`.
- **Follow-up — XOR scan alternative:** Bitwise XORing all elements runs in $O(n)$ time and $O(1)$ space, failing the $O(\log n)$ requirement that leverages sorted order.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(\log n)$ | Advances `l` by at least 2 or halves `r` on every step. |
| **Space** | $O(1)$ | Uses only scalar indices. |

> **Interview Pattern:** Structural Parity Alignment (`if (mid % 2 == 1) --mid;`). Align `mid` to a canonical block boundary so local neighbor checks detect global index shifts.
