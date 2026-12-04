---
title: House Robber II
order: 105
subsection: "Dynamic Programming"
difficulty: Medium
leetcode: https://leetcode.com/problems/house-robber-ii/
tags: [dsa, cpp, faang-160, dynamic-programming, arrays]
---

# LeetCode 213 — House Robber II

**LeetCode:** [House Robber II](https://leetcode.com/problems/house-robber-ii/)

## Problem

All houses at this place are **arranged in a circle**, meaning the first house (`0`) and the last house (`n - 1`) are adjacent neighbors. Given an integer array `nums` representing the amount of money of each house, return the **maximum amount of money** you can rob tonight without alerting the police.

**Example:**
```text
Input:  nums = {1, 2, 3, 1}
Output: 4
Explanation: House 0 and house 3 cannot both be robbed; max(robRange(0..2), robRange(1..3)) = max(4, 3) = 4.
```

---

## Optimal Approach: Two-Pass Circular Boundary Decomposition ($O(1)$ Space)

### 1. Core Intuition

Because house `0` and house `n - 1` cannot **both** be robbed in any valid circular plan, every valid selection must exclude at least one of them:
1. **Case A:** Exclude house `n - 1` and run standard linear House Robber (LC 198) on `nums[0 .. n - 2]`.
2. **Case B:** Exclude house `0` and run standard linear House Robber (LC 198) on `nums[1 .. n - 1]`.

Taking `max(robRange(0, n - 2), robRange(1, n - 1))` breaks the circular dependency into two independent linear subproblems.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
    int robLinear(const vector<int>& nums, int start, int end) {
        int prev2 = 0;
        int prev1 = 0;
        for (int i = start; i <= end; ++i) {
            int curr = max(prev1, prev2 + nums[i]);
            prev2 = prev1;
            prev1 = curr;
        }
        return prev1;
    }

public:
    int rob(vector<int>& nums) {
        int n = static_cast<int>(nums.size());
        if (n == 1) return nums[0];

        return max(robLinear(nums, 0, n - 2),
                   robLinear(nums, 1, n - 1));
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {2, 3, 2}` (`n = 3`)

- `robLinear(nums, 0, 1)` (`{2, 3}`): returns `3`.
- `robLinear(nums, 1, 2)` (`{3, 2}`): returns `3`.
- `max(3, 3) = 3`.

**Final Output:** `3`

### 4. Why This Works

If an optimal circular solution robs neither `0` nor `n - 1`, it is still captured by both linear ranges (`[0, n - 2]` and `[1, n - 1]`), so no valid circular subset is ever missed.

### 5. Important Edge Cases & Follow-Ups

- **Single-element array (`nums = {7}`):** When `n == 1`, both `[0, -1]` and `[1, 0]` would be empty ranges—handling `if (n == 1) return nums[0];` upfront ensures `7` is returned.
- **Follow-up — House Robber III on a Binary Tree (LC 337):** Post-order tree DP returning `{robRoot, skipRoot}` pair per node in $O(n)$ time.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Runs two linear passes of length $n - 1$. |
| **Space** | $O(1)$ | Reuses the two-variable rolling linear solver without slicing arrays. |

> **Interview Pattern:** Circular Constraint Splitting (`max(solve(0..n-2), solve(1..n-1))`). Always handle `n == 1` before slicing `[0, n - 2]` and `[1, n - 1]`.
