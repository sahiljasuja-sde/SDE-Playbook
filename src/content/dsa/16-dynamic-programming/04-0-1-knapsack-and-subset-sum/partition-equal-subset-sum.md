---
title: Partition Equal Subset Sum
order: 1027
difficulty: Medium
leetcode: https://leetcode.com/problems/partition-equal-subset-sum/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, knapsack, subset-sum]
subsection: "Dynamic Programming - 0/1 Knapsack and Subset Sum"
---

# LeetCode 416 — Partition Equal Subset Sum

**LeetCode:** [Partition Equal Subset Sum](https://leetcode.com/problems/partition-equal-subset-sum/)

## Problem

Given an integer array `nums`, return `true` *if you can partition the array into two subsets such that the sum of the elements in both subsets is equal or `false` otherwise*.

**Example:**
```text
Input:  nums = {1, 5, 11, 5}
Output: true
Explanation: Array partitions into {1, 5, 5} and {11}, each summing to totalSum / 2 = 11.
```

---

## Optimal Approach: Reverse-Loop 1D Boolean Subset Sum ($O(\text{Target})$ Space)

### 1. Core Intuition

Partitioning `nums` into two equal-sum subsets requires `totalSum` to be even and reduces directly to finding whether **any subset** sums to `target = totalSum / 2`:
1. If `totalSum % 2 != 0`, return `false` immediately.
2. Maintain `vector<bool> dp(target + 1, false)` where `dp[w]` indicates whether sum `w` is achievable using a subset of processed elements, seeded with `dp[0] = true`.
3. For each item `x` in `nums`, sweep capacity `w` **backward** from `target` down to `x` so `x` is used at most once:
   $$\text{dp}[w] = \text{dp}[w] \;\lor\; \text{dp}[w - x]$$

### 2. Optimal C++ Solution

```cpp
#include <numeric>
#include <vector>
using namespace std;

class Solution {
public:
    bool canPartition(vector<int>& nums) {
        int totalSum = accumulate(nums.begin(), nums.end(), 0);
        if (totalSum % 2 != 0) {
            return false;
        }

        int target = totalSum / 2;
        vector<bool> dp(target + 1, false);
        dp[0] = true;

        for (int x : nums) {
            if (x > target) {
                return false;
            }
            for (int w = target; w >= x; --w) {
                dp[w] = dp[w] || dp[w - x];
            }
            if (dp[target]) {
                return true;
            }
        }

        return dp[target];
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 5, 11, 5}` (`totalSum = 22`, `target = 11`)

- Init: `dp[0] = true` (all others `false`).
- `x = 1`: `dp[1] = true`.
- `x = 5`: `dp[6] = true, dp[5] = true`.
- `x = 11`: `dp[11] = dp[11] || dp[0] = true` $\rightarrow$ early exit returns `true`!

**Final Output:** `true`

### 4. Why This Works

Iterating `w` from `target` down to `x` guarantees `dp[w - x]` comes strictly from *prior* items (before `x` was considered), preventing an item from being added multiple times to reach `w`.

### 5. Important Edge Cases & Follow-Ups

- **Odd `totalSum` (`nums = {1, 2, 3, 5}`):** Immediate modulo check returns `false` in $O(n)$ time.
- **Single oversized element (`nums = {1, 100}`):** `x > target` (`100 > 50`) detects impossibility immediately.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \cdot \text{target})$ | Evaluates up to `target = totalSum / 2` capacities per element. |
| **Space** | $O(\text{target})$ | Single 1D boolean table of size `target + 1`. |

> **Interview Pattern:** 0/1 Subset-Sum Existence (`for w = target down to x: dp[w] = dp[w] || dp[w - x]`). Always sweep capacity **backward** in 0/1 Knapsack so each item is selected at most once.
