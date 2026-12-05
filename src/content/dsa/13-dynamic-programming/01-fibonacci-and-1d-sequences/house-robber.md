---
title: House Robber
order: 1004
difficulty: Medium
leetcode: https://leetcode.com/problems/house-robber/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, arrays]
subsection: "Dynamic Programming - Fibonacci and 1D Sequences"
---

# LeetCode 198 — House Robber

**LeetCode:** [House Robber](https://leetcode.com/problems/house-robber/)

## Problem

You are a professional robber planning to rob houses along a street. Each house has a certain amount of money stashed, the only constraint stopping you from robbing each of them is that **adjacent houses have security systems connected** and it will automatically contact the police if two adjacent houses were broken into on the same night. Given an integer array `nums` representing the amount of money of each house, return the **maximum amount of money you can rob tonight without alerting the police**.

**Example:**
```text
Input:  nums = {2, 7, 9, 3, 1}
Output: 12
Explanation: Rob house 0 (2) + house 2 (9) + house 4 (1) = 12.
```

---

## Optimal Approach: Take-or-Skip Rolling 1D DP ($O(1)$ Space)

### 1. Core Intuition

At house `i` with value `x = nums[i]`, you have exactly two mutually exclusive choices:
1. **Skip house `i`:** Keep the best loot achievable up to house `i - 1` (`prev1`).
2. **Rob house `i`:** Collect `x` plus the best loot achievable up to house `i - 2` (`prev2 + x`), respecting the non-adjacency rule.

$$\text{curr} = \max(\text{prev1},\; \text{prev2} + x)$$

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int rob(vector<int>& nums) {
        int prev2 = 0; // dp[i - 2]
        int prev1 = 0; // dp[i - 1]

        for (int x : nums) {
            int curr = max(prev1, prev2 + x);
            prev2 = prev1;
            prev1 = curr;
        }

        return prev1;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {2, 7, 9, 3, 1}`

- Init: `prev2 = 0, prev1 = 0`.
- `x = 2`: `curr = max(0, 0 + 2) = 2` (`prev2 = 0, prev1 = 2`).
- `x = 7`: `curr = max(2, 0 + 7) = 7` (`prev2 = 2, prev1 = 7`).
- `x = 9`: `curr = max(7, 2 + 9) = 11` (`prev2 = 7, prev1 = 11`).
- `x = 3`: `curr = max(11, 7 + 3) = 11` (`prev2 = 11, prev1 = 11`).
- `x = 1`: `curr = max(11, 11 + 1) = 12` (`prev2 = 11, prev1 = 12`).

**Final Output:** `12`

### 4. Why This Works

Any valid non-adjacent subset ending at or before `i` either excludes `i` (bounded by `dp[i - 1]`) or includes `i` and excludes `i - 1` (bounded by `nums[i] + dp[i - 2]`), so `max(prev1, prev2 + x)` is exact.

### 5. Important Edge Cases & Follow-Ups

- **Single house (`nums = {5}`):** Loop runs once, returning `5`.
- **All zeros (`nums = {0, 0, 0}`):** Returns `0`.
- **Follow-up — Delete and Earn (LC 740):** Aggregate `points[val] += val` into a value-indexed array and run the exact same House Robber recurrence.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass over `nums`. |
| **Space** | $O(1)$ | Tracks only two rolling variables (`prev2`, `prev1`). |

> **Interview Pattern:** Non-Adjacent Take-or-Skip (`curr = max(prev1, prev2 + x)`). Foundation for House Robber II (LC 213), House Robber III (LC 337), and Delete and Earn (LC 740).
