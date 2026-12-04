---
title: 3Sum Closest
order: 3
subsection: Two Pointers
difficulty: Medium
tags: [dsa, cpp, two-pointers, sorting]
---

# LeetCode 16 — 3Sum Closest

**LeetCode:** [#16 3Sum Closest](https://leetcode.com/problems/three-sum-closest/) · Medium

## Problem

Given an integer array `nums` of length `n` and an integer `target`, find three integers in `nums` such that the sum is closest to `target`. Return the sum of the three integers. You may assume that each input has exactly one solution.

**Example:**
```text
Input:  nums = {-1, 2, 1, -4}, target = 1
Output: 2
Explanation: The sum that is closest to the target is 2 (-1 + 2 + 1 = 2).
```

---

## Optimal Approach: Sorting + Converging Two Pointers

### 1. Core Intuition

Just like `3Sum`, sorting `nums` allows us to fix `nums[i]` and sweep `left = i + 1` and `right = n - 1` inward. At every step, we compute:
$$sum = nums[i] + nums[left] + nums[right]$$
and check whether the distance $|sum - target|$ improves upon our best recorded distance $|closest - target|$.

- If $sum == target$, the distance is $0$ (optimal), so we can return `target` immediately.
- If $sum &lt; target$, incrementing `left` increases `sum` toward `target`.
- If $sum &gt; target$, decrementing `right` decreases `sum` toward `target`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <cstdlib>
#include <vector>
using namespace std;

class Solution {
public:
    int threeSumClosest(vector<int>& nums, int target) {
        sort(nums.begin(), nums.end());
        int n = static_cast<int>(nums.size());
        int closest = nums[0] + nums[1] + nums[2];

        for (int i = 0; i < n - 2; ++i) {
            if (i > 0 && nums[i] == nums[i - 1]) continue;

            int left = i + 1;
            int right = n - 1;

            while (left < right) {
                int sum = nums[i] + nums[left] + nums[right];

                if (sum == target) {
                    return sum;  // Distance is 0, cannot get closer
                }

                if (abs(sum - target) < abs(closest - target)) {
                    closest = sum;
                }

                if (sum < target) {
                    ++left;
                } else {
                    --right;
                }
            }
        }

        return closest;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {-1, 2, 1, -4}`, `target = 1`  
**After sorting:** `nums = {-4, -1, 1, 2}`  
**Initially:** `closest = -4 + (-1) + 1 = -4` (`|-4 - 1| = 5`)

- **Outer `i = 0` (`nums[0] = -4`):**
  - **Step 1:** `left = 1 (-1)`, `right = 3 (2)` $\rightarrow$ `sum = -4 - 1 + 2 = -3`.
    - `|-3 - 1| = 4 < 5` $\rightarrow$ update `closest = -3`.
    - `-3 < 1` $\rightarrow$ `++left` (`left = 2`).
  - **Step 2:** `left = 2 (1)`, `right = 3 (2)` $\rightarrow$ `sum = -4 + 1 + 2 = -1`.
    - `|-1 - 1| = 2 < 4` $\rightarrow$ update `closest = -1`.
    - `-1 < 1` $\rightarrow$ `++left` (`left = 3`, inner loop ends).
- **Outer `i = 1` (`nums[1] = -1`):**
  - **Step 1:** `left = 2 (1)`, `right = 3 (2)` $\rightarrow$ `sum = -1 + 1 + 2 = 2`.
    - `|2 - 1| = 1 < 2` $\rightarrow$ update `closest = 2`.
    - `2 > 1` $\rightarrow$ `--right` (`right = 2`, inner loop ends).

**Final Output:** `2`

### 4. Why This Works

When `sum < target`, any pair `(left, r)` with `r < right` satisfies `nums[i] + nums[left] + nums[r] <= sum < target`, which is strictly farther from `target` than `(left, right)`. Therefore, eliminating `left` never discards the closest triplet.

### 5. Important Edge Cases

- **Initializing `closest`:** Never initialize `closest = INT_MAX` because `abs(INT_MAX - target)` overflows signed 32-bit `int` when `target < 0`. Initializing with `nums[0] + nums[1] + nums[2]` avoids overflow completely.
- **Exact hit:** `nums = {0, 0, 0}, target = 1` returns `0`; `nums = {1, 1, 1, 0}, target = 3` hits `sum == target` and exits immediately.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n^2)$ | $O(n \log n)$ sort plus $n$ anchors each performing an $O(n)$ inward pointer scan. |
| **Space** | $O(1)$ | Constant extra variables (`closest`, `left`, `right`, `sum`). |

&gt; **Interview Pattern:** Two-Pointer Optimization with Distance Metric. When exact equality isn't guaranteed, track the minimum `abs(current - target)` while moving pointers monotonically toward `target`.
