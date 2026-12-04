---
title: Trapping Rain Water
order: 6
subsection: Two Pointers
difficulty: Hard
tags: [dsa, cpp, two-pointers, dynamic-programming]
---

# LeetCode 42 — Trapping Rain Water

**LeetCode:** [#42 Trapping Rain Water](https://leetcode.com/problems/trapping-rain-water/) · Hard

## Problem

Given `n` non-negative integers representing an elevation map where the width of each bar is `1`, compute how much water it can trap after raining.

**Example:**
```text
Input:  height = {0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1}
Output: 6
Explanation: 6 units of rain water are trapped across the elevation valleys.
```

---

## Optimal Approach: Two Pointers with Running Boundary Maxima

### 1. Core Intuition

At any index `i`, the water trapped directly above bar `i` is determined by the tallest bar to its left and the tallest bar to its right:
$$water[i] = \max\Big(0,\; \min(maxLeft[i], maxRight[i]) - height[i]\Big)$$

Instead of precomputing two $O(n)$ prefix/suffix arrays, place pointers at `left = 0` and `right = n - 1` with running maxima `leftMax` and `rightMax`.
- Notice that `leftMax` is a lower bound on the true maximum to the right of `right`? No—`leftMax` is the exact maximum of `height[0..left]`, and `rightMax` is the exact maximum of `height[right..n-1]`.
- Whenever `height[left] <= height[right]`, we are guaranteed that `leftMax <= rightMax` (because the smaller side always advances). Thus, the true right maximum for `left` is at least `rightMax >= leftMax`, meaning `leftMax` alone determines the water level at `left`!

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int trap(vector<int>& height) {
        int left = 0;
        int right = static_cast<int>(height.size()) - 1;
        int leftMax = 0;
        int rightMax = 0;
        int water = 0;

        while (left < right) {
            if (height[left] <= height[right]) {
                // leftMax is guaranteed <= true right maximum at index left
                leftMax = max(leftMax, height[left]);
                water += leftMax - height[left];
                ++left;
            } else {
                // rightMax is guaranteed < true left maximum at index right
                rightMax = max(rightMax, height[right]);
                water += rightMax - height[right];
                --right;
            }
        }

        return water;
    }
};
```

### 3. Detailed Dry Run

**Input:** `height = {0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1}`  
**Initially:** `left = 0, right = 11, leftMax = 0, rightMax = 0, water = 0`

- **Step 1:** `left = 0 (0) <= right = 11 (1)` $\rightarrow$ `leftMax = 0`, `water += 0 - 0 = 0`, `left = 1`.
- **Step 2:** `left = 1 (1) <= right = 11 (1)` $\rightarrow$ `leftMax = 1`, `water += 1 - 1 = 0`, `left = 2`.
- **Step 3:** `left = 2 (0) <= right = 11 (1)` $\rightarrow$ `leftMax = 1`, `water += 1 - 0 = 1`, `left = 3`.
- **Step 4:** `left = 3 (2) > right = 11 (1)` $\rightarrow$ `rightMax = 1`, `water += 1 - 1 = 0`, `right = 10`.
- **Step 5:** `left = 3 (2) <= right = 10 (2)` $\rightarrow$ `leftMax = 2`, `water += 2 - 2 = 0`, `left = 4`.
- **Step 6:** `left = 4 (1) <= right = 10 (2)` $\rightarrow$ `leftMax = 2`, `water += 2 - 1 = 1` (`water = 2`), `left = 5`.
- **Step 7:** `left = 5 (0) <= right = 10 (2)` $\rightarrow$ `leftMax = 2`, `water += 2 - 0 = 2` (`water = 4`), `left = 6`.
- **Step 8:** `left = 6 (1) <= right = 10 (2)` $\rightarrow$ `leftMax = 2`, `water += 2 - 1 = 1` (`water = 5`), `left = 7`.
- **Steps 9–11:** `left = 7 (3)` stays anchored while `right` moves `10 -> 9 (1, traps +1 = 6) -> 8 (2, traps +0) -> 7`. Loop ends.

**Final Output:** `6`

### 4. Why This Works

Whenever `height[left] <= height[right]`, every bar previously popped on the right was strictly greater than `leftMax` (otherwise `right` wouldn't have moved while `left` stayed at `leftMax`). Consequently, `maxRight[left] >= height[right] >= leftMax = maxLeft[left]`, so `min(maxLeft[left], maxRight[left]) == leftMax` holds with certainty.

### 5. Important Edge Cases

- **Monotonic slope:** `height = {1, 2, 3, 4}` or `{4, 3, 2, 1}` $\rightarrow$ `leftMax` or `rightMax` updates to `height[i]` on every step, trapping `0` water.
- **Single or two bars:** `height = {5}` or `{5, 2}` $\rightarrow$ `0` units trapped.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single converging pass over all `n` bars. |
| **Space** | $O(1)$ | Replaces $O(n)$ prefix/suffix arrays with two running max variables. |

&gt; **Interview Pattern:** Two-Pointer Prefix/Suffix Compression. When an element's value depends on $\min(\text{prefixMax}, \text{suffixMax})$, converging from both ends lets you resolve whichever side currently has the smaller boundary.
