---
title: Trapping Rain Water
order: 17
subsection: "Two Pointers & Sliding Window"
difficulty: Hard
leetcode: https://leetcode.com/problems/trapping-rain-water/
tags: [dsa, cpp, faang-160, two-pointers, arrays, dynamic-programming]
---

# LeetCode 42 — Trapping Rain Water

**LeetCode:** [Trapping Rain Water](https://leetcode.com/problems/trapping-rain-water/)

## Problem

Given $n$ non-negative integers representing an elevation map where the width of each bar is `1`, compute how much water it can trap after raining.

**Example:**
```text
Input:  height = {0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1}
Output: 6
Explanation: Water trapped at index i equals min(maxLeft[i], maxRight[i]) - height[i].
```

---

## Optimal Approach: Single-Pass Converging Two Pointers ($O(1)$ Space)

### 1. Core Intuition

At any column `i`, the water column above `height[i]` is governed by the lower of the tallest bar to its left and the tallest bar to its right:
$$\text{water}[i] = \min(\text{leftMax}[i],\; \text{rightMax}[i]) - \text{height}[i]$$

Instead of precomputing two $O(n)$ prefix/suffix max arrays, converge `l = 0` and `r = n - 1` while tracking running `leftMax` and `rightMax`:
- If `height[l] < height[r]`, then `leftMax <= rightMax` is guaranteed (since `height[r]` already provides a right wall at least as tall as everything seen from the left so far!). Thus `leftMax` alone bottlenecks index `l`: update `leftMax = max(leftMax, height[l])`, add `leftMax - height[l]`, and `++l`.
- Symmetrically, if `height[r] <= height[l]`, `rightMax` bottlenecks index `r`: update `rightMax = max(rightMax, height[r])`, add `rightMax - height[r]`, and `--r`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int trap(vector<int>& height) {
        int l = 0;
        int r = static_cast<int>(height.size()) - 1;
        int leftMax = 0;
        int rightMax = 0;
        int water = 0;

        while (l < r) {
            if (height[l] < height[r]) {
                leftMax = max(leftMax, height[l]);
                water += leftMax - height[l];
                ++l;
            } else {
                rightMax = max(rightMax, height[r]);
                water += rightMax - height[r];
                --r;
            }
        }

        return water;
    }
};
```

### 3. Detailed Dry Run

**Input:** `height = {4, 2, 0, 3, 2, 5}`

- `l = 0 (4), r = 5 (5)`: `4 < 5` $\rightarrow$ `leftMax = 4`, `water += 0`, `l = 1`.
- `l = 1 (2), r = 5 (5)`: `2 < 5` $\rightarrow$ `leftMax = 4`, `water += 4 - 2 = 2`, `l = 2`.
- `l = 2 (0), r = 5 (5)`: `0 < 5` $\rightarrow$ `leftMax = 4`, `water += 4 - 0 = 4` (`water = 6`), `l = 3`.
- `l = 3 (3), r = 5 (5)`: `3 < 5` $\rightarrow$ `leftMax = 4`, `water += 4 - 3 = 1` (`water = 7`), `l = 4`.
- `l = 4 (2), r = 5 (5)`: `2 < 5` $\rightarrow$ `leftMax = 4`, `water += 4 - 2 = 2` (`water = 9`), `l = 5`.

**Final Output:** `9`

### 4. Why This Works

Processing whichever side currently has the smaller boundary bar guarantees that the opposite side holds a wall at least as high as the current running maximum, making `min(leftMax, rightMax)` exact without knowing intermediate heights.

### 5. Important Edge Cases & Follow-Ups

- **Monotonically increasing or decreasing array (`{1, 2, 3, 4}`):** `leftMax == height[l]` at every step, yielding `0` trapped water.
- **Follow-up — Monotonic stack alternative:** Computes water horizontally layer-by-layer in $O(n)$ time and $O(n)$ stack space.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass where `l` and `r` converge in $n - 1$ steps. |
| **Space** | $O(1)$ | Replaces prefix/suffix max arrays with four integer variables. |

> **Interview Pattern:** Two-Pointer Prefix/Suffix Max Compression. Whenever an element depends on `min(prefixMax[i], suffixMax[i])`, process the smaller boundary pointer first to resolve the minimum in $O(1)$ space.
