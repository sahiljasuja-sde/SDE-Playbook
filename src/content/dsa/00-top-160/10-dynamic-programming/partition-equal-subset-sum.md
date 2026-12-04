---
title: Partition Equal Subset Sum
order: 114
subsection: "Dynamic Programming"
difficulty: Medium
leetcode: https://leetcode.com/problems/partition-equal-subset-sum/
tags: [dsa, cpp, faang-160, dynamic-programming, arrays]
---

# LeetCode 416 — Partition Equal Subset Sum

**LeetCode:** [Partition Equal Subset Sum](https://leetcode.com/problems/partition-equal-subset-sum/)

## Problem

Given an integer array `nums` of positive integers, return `true` if you can partition the array into **two subsets** such that the sum of the elements in both subsets is **equal**, or `false` otherwise.

**Example:**
```text
Input:  nums = {1, 5, 11, 5}
Output: true
Explanation: Total sum is 22; subset {1, 5, 5} reaches target 22 / 2 = 11.
```

---

## Optimal Approach: 1D Reverse-Sweep 0/1 Knapsack Subset Sum DP

### 1. Core Intuition

Partitioning into two equal-sum subsets is equivalent to finding a subset whose sum equals `target = totalSum / 2`:
1. Compute `totalSum = accumulate(nums.begin(), nums.end(), 0)`. If `totalSum % 2 != 0`, return `false` immediately.
2. Let `target = totalSum / 2` and initialize `vector<bool> dp(target + 1, false)` with `dp[0] = true`.
3. For each `num` in `nums`:
   - Iterate `s` **backward** from `target` down to `num` (reverse iteration ensures each element `num` is used **at most once** per item!):
     - `if (dp[s - num]) dp[s] = true;`
   - If `dp[target]` becomes `true`, return `true` immediately!
4. Return `dp[target]`.

### 2. Optimal C++ Solution

```cpp
#include <numeric>
#include <vector>
using namespace std;

class Solution {
public:
    bool canPartition(vector<int>& nums) {
        int totalSum = accumulate(nums.begin(), nums.end(), 0);
        if (totalSum % 2 != 0) return false;

        int target = totalSum / 2;
        vector<bool> dp(target + 1, false);
        dp[0] = true;

        for (int num : nums) {
            if (num > target) return false;
            for (int s = target; s >= num; --s) {
                if (dp[s - num]) {
                    dp[s] = true;
                }
            }
            if (dp[target]) return true;
        }

        return dp[target];
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 5, 11, 5}` (`totalSum = 22`, `target = 11`)

- Init: `dp[0] = true`.
- `num = 1`: `dp[1] = true`.
- `num = 5`: `dp[6] = true`, `dp[5] = true`.
- `num = 11`: `dp[11] = true` (`dp[11 - 11] == dp[0]`) $\rightarrow$ `if (dp[target]) return true;` exits early!

**Final Output:** `true`

### 4. Why This Works

Sweeping `s` backward from `target` down to `num` reads `dp[s - num]` from the **previous item's state**, preventing `num` from chaining onto itself within the same iteration (which would incorrectly solve unbounded subset sum).

### 5. Important Edge Cases & Follow-Ups

- **Single element (`nums = {2}`):** `target = 1`, `num = 2 > target` returns `false` immediately.
- **Follow-up — `std::bitset` word-level optimization:** When `target <= 10000`, `bitset<10001> dp(1); for (int x : nums) dp |= (dp << x); return dp[target];` computes all subset sums 64 bits at a time in $O(N \cdot \text{target} / 64)$ time!

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(N \cdot \text{target})$ | Outer loop over $N$ items; inner loop sweeps up to `target = sum / 2`. |
| **Space** | $O(\text{target})$ | 1D boolean DP table of size `target + 1`. |

> **Interview Pattern:** 0/1 Knapsack Reverse-Sweep 1D DP (`for (int s = target; s >= num; --s)`). Always sweep backward for 0/1 single-use items and forward for unbounded items.
