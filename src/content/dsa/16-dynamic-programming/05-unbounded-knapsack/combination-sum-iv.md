---
title: Combination Sum IV
order: 1040
difficulty: Medium
leetcode: https://leetcode.com/problems/combination-sum-iv/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, unbounded-knapsack]
subsection: "Dynamic Programming - Unbounded Knapsack"
---

# LeetCode 377 — Combination Sum IV

**LeetCode:** [Combination Sum IV](https://leetcode.com/problems/combination-sum-iv/)

## Problem

Given an array of **distinct** integers `nums` and a target integer `target`, return *the number of possible combinations that add up to `target`*. **Note:** Different sequences are counted as different combinations (i.e., **ordered permutations**).

**Example:**
```text
Input:  nums = {1, 2, 3}, target = 4
Output: 7
Explanation: Ordered sequences summing to 4: (1,1,1,1), (1,1,2), (1,2,1), (2,1,1), (1,3), (3,1), (2,2).
```

---

## Optimal Approach: Target-Outer / Coin-Inner Permutation Count DP ($O(\text{Target})$ Space)

### 1. Core Intuition

Because different orderings `(1, 3)` and `(3, 1)` count as **distinct sequences**, partition valid sequences summing to `w` by **which number `x` appears last**:
$$\text{dp}[w] = \sum_{x \in \text{nums},\; x \le w} \text{dp}[w - x], \quad \text{dp}[0] = 1$$
Putting **capacity `w` in the outer loop** and **`nums` in the inner loop** allows any element `x` to be appended after any prefix sum `w - x` in arbitrary order.

### 2. Optimal C++ Solution

```cpp
#include <cstdint>
#include <vector>
using namespace std;

class Solution {
public:
    int combinationSum4(vector<int>& nums, int target) {
        vector<uint64_t> dp(target + 1, 0);
        dp[0] = 1;

        for (int w = 1; w <= target; ++w) {
            for (int x : nums) {
                if (w >= x) {
                    dp[w] += dp[w - x];
                }
            }
        }

        return static_cast<int>(dp[target]);
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 2, 3}`, `target = 4`

- `dp[0] = 1`.
- `w = 1`: `dp[0] = 1`.
- `w = 2`: `dp[1] + dp[0] = 1 + 1 = 2`.
- `w = 3`: `dp[2] + dp[1] + dp[0] = 2 + 1 + 1 = 4`.
- `w = 4`: `dp[3] + dp[2] + dp[1] = 4 + 2 + 1 = 7`.

**Final Output:** `7`

### 4. Why This Works

Every non-empty ordered tuple summing to `w` ends with a unique last element `x in nums` preceded by an ordered tuple summing to `w - x`, so summing `dp[w - x]` over all `x <= w` counts all permutations without overlap.

### 5. Important Edge Cases & Follow-Ups

- **Negative numbers follow-up:** If `nums` contained negative integers (e.g., `{-1, 1}`), cycles like `1 - 1 + 1 - 1 ...` would create infinite sequences unless a maximum sequence length `K` is imposed (`dp[len][w]`).
- **Intermediate overflow:** `uint64_t` prevents signed overflow UB on intermediate `w < target` entries whose permutation counts exceed `INT_MAX`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(N \cdot \text{target})$ | Evaluates $N$ transitions for every capacity `1 .. target`. |
| **Space** | $O(\text{target})$ | Single 1D integer array of size `target + 1`. |

> **Interview Pattern:** Unbounded Permutation Count (`Outer = Target, Inner = Items`). Generalizes Climbing Stairs (`nums = {1, 2}`) to arbitrary step sets.
