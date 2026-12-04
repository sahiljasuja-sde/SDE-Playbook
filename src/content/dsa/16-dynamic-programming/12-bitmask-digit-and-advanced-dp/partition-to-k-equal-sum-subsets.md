---
title: Partition to K Equal Sum Subsets
order: 1100
difficulty: Medium
leetcode: https://leetcode.com/problems/partition-to-k-equal-sum-subsets/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, bitmask, sorting]
subsection: "Dynamic Programming - Bitmask, Digit, and Advanced DP"
---

# LeetCode 698 — Partition to K Equal Sum Subsets

**LeetCode:** [Partition to K Equal Sum Subsets](https://leetcode.com/problems/partition-to-k-equal-sum-subsets/)

## Problem

Given an integer array `nums` and an integer `k`, return `true` if it is possible to divide this array into `k` non-empty subsets whose sums are all equal.

**Example:**
```text
Input:  nums = {4, 3, 2, 3, 5, 2, 1}, k = 4
Output: true
Explanation: Divide into 4 subsets each summing to 5: {5}, {1, 4}, {2, 3}, {2, 3}.
```

---

## Optimal Approach: Modular-Bucket Bitmask DP ($O(n \cdot 2^n)$)

### 1. Core Intuition

First check that `totalSum % k == 0` (`target = totalSum / k`) and no single element exceeds `target`. Sort `nums` ascending (`n <= 16`) and represent any chosen subset of elements by an `n`-bit integer `mask`:
- Define `dp[mask]` as the **current incomplete bucket sum (`sum(mask) % target`)** if `mask` can be validly partitioned into completed buckets of sum `target` plus one partial bucket `< target`, or `-1` if `mask` is unreachable (`dp[0] = 0`).
- From any reachable `mask` (`dp[mask] != -1`), iterate over unused elements `i` (`!(mask & (1 << i))`):
  - Because `nums` is sorted ascending, if `dp[mask] + nums[i] > target`, **all subsequent elements `j > i` also exceed `target`**, so `break` immediately!
  - Otherwise, set `dp[mask | (1 << i)] = (dp[mask] + nums[i]) % target` (automatically resetting to `0` whenever a bucket hits `target`).

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

class Solution {
public:
    bool canPartitionKSubsets(vector<int>& nums, int k) {
        int totalSum = accumulate(nums.begin(), nums.end(), 0);
        if (totalSum % k != 0) {
            return false;
        }

        int target = totalSum / k;
        sort(nums.begin(), nums.end());
        if (nums.back() > target) {
            return false;
        }

        int n = static_cast<int>(nums.size());
        int totalMasks = 1 << n;
        vector<int> dp(totalMasks, -1);
        dp[0] = 0;

        for (int mask = 0; mask < totalMasks; ++mask) {
            if (dp[mask] == -1) {
                continue;
            }
            for (int i = 0; i < n; ++i) {
                if (mask & (1 << i)) {
                    continue;
                }
                if (dp[mask] + nums[i] > target) {
                    break; // Sorted order guarantees all remaining elements also overflow
                }
                int nextMask = mask | (1 << i);
                dp[nextMask] = (dp[mask] + nums[i]) % target;
            }
        }

        return dp[totalMasks - 1] == 0;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {4, 3, 2, 3, 5, 2, 1}, k = 4`

- `totalSum = 20`, `target = 5`, sorted `nums = {1, 2, 2, 3, 3, 4, 5}`.
- `dp[0] = 0`.
- `mask = 0`:
  - `i = 0 (1)`: `dp[0000001] = 1`.
  - `i = 5 (4)`: `dp[0100000] = 4`.
  - `i = 6 (5)`: `dp[1000000] = (0 + 5) % 5 = 0`.
- `mask = 0000001` (`dp = 1`): `i = 5 (4)` yields `dp[0100001] = (1 + 4) % 5 = 0`.
- Combining `{1, 4}`, `{2, 3}`, `{2, 3}`, and `{5}` reaches `dp[1111111] = 0` $\rightarrow$ returns `true`.

**Final Output:** `true`

### 4. Why This Works

Every completed bucket has exact sum `target`, so for any valid subset `mask`, the residual partial bucket sum is uniquely `sum(mask) % target` regardless of the order in which elements were packed.

### 5. Important Edge Cases & Follow-Ups

- **Largest element exceeds `target` (`nums = {1, 2, 10}, k = 2`):** Caught in $O(n \log n)$ before allocating `dp`.
- **`k == 1`:** `target = totalSum`, `dp[(1 << n) - 1] = 0`, returns `true`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \cdot 2^n)$ | Evaluates up to $n$ transitions across $2^n$ bitmasks ($n \le 16$, with early sorted `break`). |
| **Space** | $O(2^n)$ | Single 1D integer table `dp` of size $2^n$. |

> **Interview Pattern:** Modular-Remainder Subset Packing (`dp[nextMask] = (dp[mask] + nums[i]) % target`, with sorted `break` pruning).
