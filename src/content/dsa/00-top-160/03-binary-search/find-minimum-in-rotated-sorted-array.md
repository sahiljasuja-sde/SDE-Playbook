---
title: Find Minimum in Rotated Sorted Array
order: 29
subsection: "Binary Search"
difficulty: Medium
leetcode: https://leetcode.com/problems/find-minimum-in-rotated-sorted-array/
tags: [dsa, cpp, faang-160, binary-search, arrays]
---

# LeetCode 153 — Find Minimum in Rotated Sorted Array

**LeetCode:** [Find Minimum in Rotated Sorted Array](https://leetcode.com/problems/find-minimum-in-rotated-sorted-array/)

## Problem

Suppose an array of length $n$ sorted in ascending order is rotated between $1$ and $n$ times. Given the rotated sorted array `nums` of **unique** elements, return the **minimum element** of this array in **$O(\log n)$ time**.

**Example:**
```text
Input:  nums = {3, 4, 5, 1, 2}
Output: 1
Explanation: Comparing nums[mid] against the right boundary nums[r] pinpoints which side holds the rotation drop.
```

---

## Optimal Approach: Right-Boundary Pivot Convergence (`while (l < r)`)

### 1. Core Intuition

Compare `nums[mid]` against the **right endpoint `nums[r]`**:
- If `nums[mid] > nums[r]`, the rotation cliff (minimum element) **must lie strictly to the right of `mid`** (`l = mid + 1`).
- Otherwise (`nums[mid] <= nums[r]`), the subarray `[mid..r]` is monotonically increasing, so `mid` itself could be the minimum or the minimum lies to its left (`r = mid`, preserving `mid`).
- Loop with `while (l < r)` until `l == r`, at which point `nums[l]` is the unique global minimum.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int findMin(vector<int>& nums) {
        int l = 0;
        int r = static_cast<int>(nums.size()) - 1;

        while (l < r) {
            int mid = l + (r - l) / 2;
            if (nums[mid] > nums[r]) {
                l = mid + 1;
            } else {
                r = mid;
            }
        }

        return nums[l];
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {3, 4, 5, 1, 2}`

- `l = 0, r = 4`: `mid = 2` (`nums[2] = 5 > nums[4] = 2`) $\rightarrow$ `l = 3`.
- `l = 3, r = 4`: `mid = 3` (`nums[3] = 1 <= nums[4] = 2`) $\rightarrow$ `r = 3`.
- Loop ends (`l == r == 3`) $\rightarrow$ returns `nums[3] = 1`.

**Final Output:** `1`

### 4. Why This Works

Comparing against `nums[r]` works uniformly for **both** rotated arrays (`nums[0] > nums[n - 1]`) and completely unrotated arrays (`nums[0] < nums[n - 1]`), whereas comparing against `nums[l]` fails when the array is unrotated.

### 5. Important Edge Cases & Follow-Ups

- **Unrotated array (`{11, 13, 15, 17}`):** `nums[mid] <= nums[r]` holds at every step, converging `r` down to `0` (`11`).
- **Follow-up — Duplicates allowed (LC 154):** When `nums[mid] == nums[r]`, decrement `--r` safely without discarding the minimum.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(\log n)$ | Halves `[l, r)` on every step until `l == r`. |
| **Space** | $O(1)$ | Uses only two integer indices. |

> **Interview Pattern:** Half-Open Right-Anchor Convergence (`while (l < r)`, `nums[mid] > nums[r] ? l = mid + 1 : r = mid`). Always anchor against `nums[r]` so unrotated inputs work without special cases.
