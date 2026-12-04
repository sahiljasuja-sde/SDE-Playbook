---
title: House Robber
order: 104
subsection: "Dynamic Programming"
difficulty: Medium
leetcode: https://leetcode.com/problems/house-robber/
tags: [dsa, cpp, faang-160, dynamic-programming, arrays]
---

# LeetCode 198 — House Robber

**LeetCode:** [House Robber](https://leetcode.com/problems/house-robber/)

## Problem

You are a professional robber planning to rob houses along a street. Each house has a certain amount of money stashed (`nums[i]`), and adjacent houses have security systems connected that will alert the police if **two adjacent houses were broken into on the same night**. Return the **maximum amount of money** you can rob tonight without alerting the police.

**Example:**
```text
Input:  nums = {2, 7, 9, 3, 1}
Output: 12
Explanation: Rob house 0 (2), house 2 (9), and house 4 (1) for a total of 2 + 9 + 1 = 12.
```

---

## Optimal Approach: Rolling Include/Exclude 1D Dynamic Programming ($O(1)$ Space)

### 1. Core Intuition

At house `i`, you face a binary decision:
- **Skip house `i`:** Carry forward the best loot achievable up to house `i - 1` (`prev1`).
- **Rob house `i`:** Add `nums[i]` to the best loot achievable up to house `i - 2` (`prev2 + nums[i]`).

$$\text{dp}[i] = \max(\text{dp}[i - 1],\; \text{dp}[i - 2] + \text{nums}[i])$$
Maintain just two rolling variables `prev2` (`dp[i - 2]`) and `prev1` (`dp[i - 1]`).

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int rob(vector<int>& nums) {
        int prev2 = 0; // Best loot up to i - 2
        int prev1 = 0; // Best loot up to i - 1

        for (int money : nums) {
            int curr = max(prev1, prev2 + money);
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
- `money = 2`: `curr = max(0, 0 + 2) = 2` $\rightarrow$ `prev2 = 0, prev1 = 2`.
- `money = 7`: `curr = max(2, 0 + 7) = 7` $\rightarrow$ `prev2 = 2, prev1 = 7`.
- `money = 9`: `curr = max(7, 2 + 9) = 11` $\rightarrow$ `prev2 = 7, prev1 = 11`.
- `money = 3`: `curr = max(11, 7 + 3) = 11` $\rightarrow$ `prev2 = 11, prev1 = 11`.
- `money = 1`: `curr = max(11, 11 + 1) = 12` $\rightarrow$ `prev2 = 11, prev1 = 12`.

**Final Output:** `12`

### 4. Why This Works

Because all house values are non-negative (`nums[i] >= 0`), `prev1` is monotonically non-decreasing, so skipping two consecutive houses (`dp[i - 3] + nums[i]`) is always dominated by `dp[i - 2] + nums[i]`.

### 5. Important Edge Cases & Follow-Ups

- **Single house (`nums = {5}`):** Loop runs once and returns `5`.
- **All zero values (`nums = {0, 0, 0}`):** Returns `0`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass over `nums`. |
| **Space** | $O(1)$ | Uses only two integer state variables (`prev1` and `prev2`). |

> **Interview Pattern:** Non-Adjacent Take-or-Skip DP (`curr = max(prev1, prev2 + val)`). Core helper for House Robber II (LC 213) and Delete and Earn (LC 740).
