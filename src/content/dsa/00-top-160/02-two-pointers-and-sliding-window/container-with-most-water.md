---
title: Container With Most Water
order: 16
subsection: "Two Pointers & Sliding Window"
difficulty: Medium
leetcode: https://leetcode.com/problems/container-with-most-water/
tags: [dsa, cpp, faang-160, two-pointers, greedy, arrays]
---

# LeetCode 11 — Container With Most Water

**LeetCode:** [Container With Most Water](https://leetcode.com/problems/container-with-most-water/)

## Problem

You are given an integer array `height` of length $n$. Find two lines that together with the x-axis form a container such that the container holds the **maximum amount of water**, and return that maximum area.

**Example:**
```text
Input:  height = {1, 8, 6, 2, 5, 4, 8, 3, 7}
Output: 49
Explanation: Lines at index 1 (height 8) and index 8 (height 7) hold min(8, 7) * (8 - 1) = 49 units.
```

---

## Optimal Approach: Greedy Opposite-End Pointer Contraction

### 1. Core Intuition

For any pair `(l, r)` (`l < r`), the water capacity is bounded by the **shorter** wall:
$$\text{Area}(l, r) = \min(\text{height}[l],\; \text{height}[r]) \times (r - l)$$

1. Start with maximum width: `l = 0`, `r = n - 1`.
2. Compute `Area(l, r)` and update `maxArea`.
3. **Greedy elimination:** Suppose `height[l] <= height[r]`. Any other partner `k` (`l < k < r`) paired with `l` has strictly smaller width (`k - l < r - l`) and height at most `height[l]` ($\min(\text{height}[l], \text{height}[k]) \le \text{height}[l]$), so `(l, r)` already dominates every remaining pair involving `l`! Advance `++l` (and symmetrically `--r` when `height[r] < height[l]`).

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int maxArea(vector<int>& height) {
        int l = 0;
        int r = static_cast<int>(height.size()) - 1;
        int best = 0;

        while (l < r) {
            int h = min(height[l], height[r]);
            best = max(best, h * (r - l));

            if (height[l] < height[r]) {
                ++l;
            } else {
                --r;
            }
        }

        return best;
    }
};
```

### 3. Detailed Dry Run

**Input:** `height = {1, 8, 6, 2, 5, 4, 8, 3, 7}`

- `l = 0 (1), r = 8 (7)`: `area = 1 * 8 = 8`, `height[0] < height[8]` $\rightarrow$ `l = 1`.
- `l = 1 (8), r = 8 (7)`: `area = 7 * 7 = 49`, `best = 49`, `height[8] < height[1]` $\rightarrow$ `r = 7`.
- Remaining pairs have width `<= 6` and height `<= 8`, never exceeding `48 < 49`.

**Final Output:** `49`

### 4. Why This Works

Moving the taller pointer can never improve the limiting `min(height[l], height[r])` factor while strictly shrinking width `r - l`, proving by exchange argument that advancing the shorter pointer never skips the global optimum.

### 5. Important Edge Cases & Follow-Ups

- **Two elements (`{1, 1}`):** Single iteration yields `1 * 1 = 1`.
- **Zero-height bars (`{0, 2}`):** `min(0, 2) * 1 = 0`, advances past `0` cleanly.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single inward contraction pass across $n$ bars. |
| **Space** | $O(1)$ | Uses only `l`, `r`, and `best`. |

> **Interview Pattern:** Shorter-Boundary Greedy Elimination (`height[l] < height[r] ? ++l : --r`). Whenever objective = `min(A[l], A[r]) * (r - l)`, always discard the smaller endpoint.
