---
title: Target Sum
order: 119
subsection: "Dynamic Programming"
difficulty: Medium
leetcode: https://leetcode.com/problems/target-sum/
tags: [dsa, cpp, faang-160, dynamic-programming, arrays]
---

# LeetCode 494 — Target Sum

**LeetCode:** [Target Sum](https://leetcode.com/problems/target-sum/)

## Problem

You are given an integer array `nums` and an integer `target`. You want to build an **expression** out of `nums` by adding one of the symbols `'+'` and `'-'` before each integer in `nums` and then concatenate all the integers. Return the number of different **expressions** that you can build which evaluates to `target`.

**Example:**
```text
Input:  nums = {1, 1, 1, 1, 1}, target = 3
Output: 5
Explanation: Partitioning elements into positive subset P and negative subset N reduces the problem to counting subsets with sum (totalSum + target) / 2 = 4.
```

---

## Optimal Approach: Algebraic Subset-Sum Reduction + 1D 0/1 Counting DP

### 1. Core Intuition

Every assignment of `'+'` and `'-'` partitions `nums` into two subsets: $P$ (assigned `'+'`) and $N$ (assigned `'-'`). We require:
$$\sum P - \sum N = \text{target} \quad \text{and} \quad \sum P + \sum N = \text{totalSum}$$
Adding both equations yields:
$$2 \sum P = \text{totalSum} + \text{target} \implies \sum P = \frac{\text{totalSum} + \text{target}}{2}$$

Thus, Target Sum reduces directly to counting **0/1 subsets summing to $P = (\text{totalSum} + \text{target}) / 2$**:
1. Compute `totalSum = accumulate(nums.begin(), nums.end(), 0)`.
2. If `abs(target) > totalSum` or `(totalSum + target) % 2 != 0`, return `0` immediately!
3. Set `int subsetTarget = (totalSum + target) / 2` and initialize `vector<int> dp(subsetTarget + 1, 0)` with `dp[0] = 1`.
4. For each `num` in `nums`, sweep `s` **backward** from `subsetTarget` down to `num`: `dp[s] += dp[s - num]`.

### 2. Optimal C++ Solution

```cpp
#include <cstdlib>
#include <numeric>
#include <vector>
using namespace std;

class Solution {
public:
    int findTargetSumWays(vector<int>& nums, int target) {
        int totalSum = accumulate(nums.begin(), nums.end(), 0);
        if (abs(target) > totalSum || (totalSum + target) % 2 != 0) {
            return 0;
        }

        int subsetTarget = (totalSum + target) / 2;
        vector<int> dp(subsetTarget + 1, 0);
        dp[0] = 1;

        for (int num : nums) {
            for (int s = subsetTarget; s >= num; --s) {
                dp[s] += dp[s - num];
            }
        }

        return dp[subsetTarget];
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 1, 1, 1, 1}`, `target = 3` (`totalSum = 5`)

- `subsetTarget = (5 + 3) / 2 = 4`.
- Init: `dp = {1, 0, 0, 0, 0}`.
- After 1st `1`: `dp = {1, 1, 0, 0, 0}`.
- After 2nd `1`: `dp = {1, 2, 1, 0, 0}`.
- After 3rd `1`: `dp = {1, 3, 3, 1, 0}`.
- After 4th `1`: `dp = {1, 4, 6, 4, 1}`.
- After 5th `1`: `dp = {1, 5, 10, 10, 5}` $\rightarrow$ `dp[4] = 5`.

**Final Output:** `5`

### 4. Why This Works

Reducing $\pm$ sign assignment to non-negative subset sum avoids shifting negative indices `[-totalSum, +totalSum]` while cutting state space in half (`subsetTarget <= totalSum`).

### 5. Important Edge Cases & Follow-Ups

- **Zeroes in `nums` (`nums = {0, 0, 1}, target = 1`):** When `num == 0`, the backward loop executes `s = 0` (`dp[0] += dp[0]`), cleanly doubling the count for each zero (`+0` vs `-0`) to return `4`.
- **Negative `target` (`nums = {1}, target = -1`):** `subsetTarget = (1 + (-1)) / 2 = 0` $\rightarrow$ returns `dp[0] = 1`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(N \cdot P)$ | $N$ items swept over $P = (\text{totalSum} + \text{target}) / 2$ states. |
| **Space** | $O(P)$ | 1D count array of size `subsetTarget + 1`. |

> **Interview Pattern:** Algebraic Sign-Partition Reduction ($\sum P = (\text{totalSum} + \text{target}) / 2$) + 0/1 Knapsack Counting DP. Always check `abs(target) > totalSum` and parity `(totalSum + target) % 2 != 0` first.
