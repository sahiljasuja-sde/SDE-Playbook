---
title: House Robber II
order: 1005
difficulty: Medium
leetcode: https://leetcode.com/problems/house-robber-ii/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, arrays]
subsection: "Dynamic Programming - Fibonacci and 1D Sequences"
---

# LeetCode 213 — House Robber II

**LeetCode:** [House Robber II](https://leetcode.com/problems/house-robber-ii/)

## Problem

All houses at this place are **arranged in a circle**, meaning the first house is the neighbor of the last one. Adjacent houses still cannot both be robbed on the same night. Given an integer array `nums` representing the amount of money of each house, return the **maximum amount of money you can rob tonight without alerting the police**.

**Example:**
```text
Input:  nums = {2, 3, 2}
Output: 3
Explanation: House 0 and house 2 are adjacent in a circle, so you cannot rob both; max loot is 3.
```

---

## Optimal Approach: Circular-to-Linear Two-Range Decomposition ($O(1)$ Space)

### 1. Core Intuition

Because house `0` and house `n - 1` are circular neighbors, **no valid robbery plan can include both `nums[0]` and `nums[n - 1]`**. This splits all feasible schedules into two overlapping **linear** subproblems:
1. **Exclude the last house:** Run standard linear House Robber on `nums[0 .. n - 2]`.
2. **Exclude the first house:** Run standard linear House Robber on `nums[1 .. n - 1]`.

Take the maximum of both linear passes (handling `n == 1` separately since `0 .. -1` would be empty).

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
    int robLinear(const vector<int>& nums, int lo, int hi) {
        int prev2 = 0;
        int prev1 = 0;

        for (int i = lo; i <= hi; ++i) {
            int curr = max(prev1, prev2 + nums[i]);
            prev2 = prev1;
            prev1 = curr;
        }

        return prev1;
    }

public:
    int rob(vector<int>& nums) {
        int n = static_cast<int>(nums.size());
        if (n == 1) {
            return nums[0];
        }

        return max(robLinear(nums, 0, n - 2), robLinear(nums, 1, n - 1));
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 2, 3, 1}` (`n = 4`)

- Range 1 (`0 .. 2`, `{1, 2, 3}`):
  - `1 -> 2 -> max(2, 1 + 3) = 4`.
- Range 2 (`1 .. 3`, `{2, 3, 1}`):
  - `2 -> 3 -> max(3, 2 + 1) = 3`.
- Result = `max(4, 3) = 4`.

**Final Output:** `4`

### 4. Why This Works

Every valid independent set on a cycle $C_n$ ($n \ge 2$) misses at least one of the two endpoints `{0, n - 1}`, so it lies entirely inside `[0, n - 2]` or `[1, n - 1]`, breaking the cycle into two acyclic paths.

### 5. Important Edge Cases & Follow-Ups

- **Single house (`nums = {7}`):** Guard `if (n == 1) return nums[0];` prevents empty range `[0, -1]`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Runs two linear sweeps of length $n - 1$. |
| **Space** | $O(1)$ | Index-bounded helper avoids copying subarrays. |

> **Interview Pattern:** Circular Constraint Breaking (`max(solve(0, n - 2), solve(1, n - 1))`). Standard reduction whenever circular boundary elements are mutually exclusive.
