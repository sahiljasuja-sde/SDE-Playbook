---
title: Valid Mountain Array
order: 28
subsection: Binary Search
difficulty: Easy
leetcode: https://leetcode.com/problems/valid-mountain-array/
tags: [dsa, cpp, two-pointers, mountain-array, array]
---

# LeetCode 941 — Valid Mountain Array

**LeetCode:** [Valid Mountain Array](https://leetcode.com/problems/valid-mountain-array/)

## Problem

Given an array of integers `arr`, return `true` if and only if it is a **valid mountain array**:
- `arr.size() >= 3`
- There exists some `i` with `0 < i < arr.size() - 1` such that `arr[0] < arr[1] < ... < arr[i]` and `arr[i] > arr[i + 1] > ... > arr[arr.size() - 1]`.

**Example:**
```text
Input:  arr = {0, 3, 2, 1}
Output: true
Explanation: Strictly increases from 0 to 3 (peak at index 1), then strictly decreases from 3 to 1.
```

---

## Optimal Approach: Single-Pass Upward &amp; Downward Climb

### 1. Core Intuition

Unlike **Peak Index in Mountain Array** (where the array is *guaranteed* to be a valid mountain), here we must verify the global property across every element—which requires inspecting all $n$ elements in $\Omega(n)$ time:
1. Walk `i` forward from `0` while `i + 1 < n && arr[i] < arr[i + 1]` (climb up to the peak).
2. Check that the peak is **neither at the start nor at the end** (`if (i == 0 || i == n - 1) return false;`)—rejecting purely decreasing or purely increasing arrays.
3. Walk `i` forward while `i + 1 < n && arr[i] > arr[i + 1]` (descend to the end).
4. Return `i == n - 1` (verifies no plateaus `arr[i] == arr[i + 1]` or second upslopes occurred).

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    bool validMountainArray(vector<int>& arr) {
        int n = static_cast<int>(arr.size());
        if (n < 3) return false;

        int i = 0;

        // 1. Climb strictly ascending slope
        while (i + 1 < n && arr[i] < arr[i + 1]) {
            ++i;
        }

        // Peak cannot be the first or last element
        if (i == 0 || i == n - 1) {
            return false;
        }

        // 2. Descend strictly descending slope
        while (i + 1 < n && arr[i] > arr[i + 1]) {
            ++i;
        }

        return i == n - 1;
    }
};
```

### 3. Detailed Dry Run

**Input:** `arr = {0, 3, 2, 1}` (`n = 4`)

- **Climb phase:** `arr[0] (0) < arr[1] (3)` $\rightarrow$ `i = 1`; `arr[1] (3) < arr[2] (2)` is `false` $\rightarrow$ peak at `i = 1`.
- **Boundary check:** `i = 1` is neither `0` nor `3` (valid).
- **Descent phase:** `arr[1] (3) > arr[2] (2)` $\rightarrow$ `i = 2`; `arr[2] (2) > arr[3] (1)` $\rightarrow$ `i = 3`.
- **Final check:** `i == 3 == n - 1` $\rightarrow$ return `true`.

### 4. Why This Works

Two sequential `while` loops enforce strict inequality (`<` then `>`), automatically rejecting equal adjacent elements (plateaus) and requiring a single unimodal transition that reaches `n - 1`.

### 5. Important Edge Cases

- **Strictly increasing (`{1, 2, 3, 4}`):** `i` reaches `n - 1` during the climb phase and is caught by `i == n - 1`, returning `false`.
- **Plateau at peak (`{0, 2, 2, 1}`):** Climb stops at `i = 1`, descent fails `2 > 2`, returns `false`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass; `i` advances from `0` to at most `n - 1`. |
| **Space** | $O(1)$ | Only two integer variables (`n` and `i`). |

&gt; **Interview Pattern:** Two-Phase Monotonic Validation. Contrast with LC 852: binary search finds a peak in $O(\log n)$ *assuming* unimodality, whereas validating unimodality requires an $O(n)$ two-phase sweep.
