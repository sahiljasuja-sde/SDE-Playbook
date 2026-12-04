---
title: Binary Search
order: 25
subsection: "Binary Search"
difficulty: Easy
leetcode: https://leetcode.com/problems/binary-search/
tags: [dsa, cpp, faang-160, binary-search, arrays]
---

# LeetCode 704 — Binary Search

**LeetCode:** [Binary Search](https://leetcode.com/problems/binary-search/)

## Problem

Given an array of integers `nums` sorted in ascending order and an integer `target`, write a function to search `target` in `nums`. If `target` exists, return its index; otherwise, return `-1`. Your algorithm must run in **$O(\log n)$ time**.

**Example:**
```text
Input:  nums = {-1, 0, 3, 5, 9, 12}, target = 9
Output: 4
Explanation: 9 exists in nums at index 4.
```

---

## Optimal Approach: Classical Inclusive-Bounds Halving Search

### 1. Core Intuition

Maintain a closed search interval `[l, r]` initialized to `[0, n - 1]`:
1. Compute the overflow-safe midpoint `int mid = l + (r - l) / 2`.
2. If `nums[mid] == target`, return `mid`.
3. If `nums[mid] < target`, discard the left half (`l = mid + 1`); otherwise discard the right half (`r = mid - 1`).
4. If `l > r`, the search space is empty—return `-1`.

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
            if (nums[mid] < target) {
                l = mid + 1;
            } else {
                r = mid - 1;
            }
        }

        return -1;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {-1, 0, 3, 5, 9, 12}`, `target = 9`

- `l = 0, r = 5`: `mid = 2` (`nums[2] = 3 < 9`) $\rightarrow$ `l = 3`.
- `l = 3, r = 5`: `mid = 4` (`nums[4] = 9 == 9`) $\rightarrow$ returns `4`.

**Final Output:** `4`

### 4. Why This Works

Using closed bounds `[l, r]` with `while (l <= r)` and strict updates (`mid + 1` / `mid - 1`) guarantees the interval shrinks by at least one element on every iteration and checks every candidate before terminating.

### 5. Important Edge Cases & Follow-Ups

- **Single-element array (`nums = {5}, target = 5`):** `while (l <= r)` executes for `l = r = 0` and returns `0`.
- **Follow-up — Why `l + (r - l) / 2` instead of `(l + r) / 2`:** When `l` and `r` are large (`> 10^9`), `l + r` overflows 32-bit signed `int`, whereas `l + (r - l) / 2` never exceeds `r`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(\log n)$ | Halves the remaining search interval on every comparison. |
| **Space** | $O(1)$ | Iterative implementation uses only three integer pointers. |

> **Interview Pattern:** Closed-Interval Halving (`while (l <= r)`, `mid = l + (r - l) / 2`). Foundation for all exact-match and boundary-convergence binary searches.
