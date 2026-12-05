---
title: Partition to K Equal Sum Subsets
order: 1033
difficulty: Medium
leetcode: https://leetcode.com/problems/partition-to-k-equal-sum-subsets/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, bitmask, backtracking]
subsection: "Dynamic Programming - 0/1 Knapsack and Subset Sum"
---

# LeetCode 698 — Partition to K Equal Sum Subsets

**LeetCode:** [Partition to K Equal Sum Subsets](https://leetcode.com/problems/partition-to-k-equal-sum-subsets/)

## Problem

Given an integer array `nums` and an integer `k`, return `true` *if it is possible to divide this array into `k` non-empty subsets whose sums are all equal*.

**Example:**
```text
Input:  nums = {4, 3, 2, 3, 5, 2, 1}, k = 4
Output: true
Explanation: Four subsets of sum 5: {5}, {1, 4}, {2, 3}, {2, 3}.
```

---

## Optimal Approach: Bitmask Memoized Bucket-Filling DFS ($O(n \cdot 2^n)$)

### 1. Core Intuition

When `totalSum % k == 0` with `target = totalSum / k`, represent the set of already-assigned elements by an $n$-bit integer `mask` (`0 <= mask < (1 << n)`). Notice that `mask` alone uniquely determines the current bucket's partial sum (`curSum`), so **any dead-end `mask` will fail regardless of the order in which its elements were selected**:
1. Sort `nums` in **descending** order so large items fail early if `nums[0] > target`.
2. Memoize dead-end states in `vector<uint8_t> failed(1 << n, 0)`.
3. In `dfs(mask, curSum)`:
   - If `mask == fullMask`, return `true`.
   - If `failed[mask]`, return `false`.
   - Try each unused index `i` (`!(mask & (1 << i))`) where `curSum + nums[i] <= target` (skipping identical adjacent unused values to prune symmetric branches):
     - Compute `nextSum = (curSum + nums[i] == target) ? 0 : (curSum + nums[i])`.
     - If `dfs(mask | (1 << i), nextSum)` succeeds, return `true`.
   - Mark `failed[mask] = 1` and return `false`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <cstdint>
#include <functional>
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
        sort(nums.begin(), nums.end(), greater<int>());
        if (nums[0] > target) {
            return false;
        }

        int n = static_cast<int>(nums.size());
        int fullMask = (1 << n) - 1;
        vector<uint8_t> failed(1 << n, 0);

        auto dfs = [&](auto& self, int mask, int curSum) -> bool {
            if (mask == fullMask) {
                return true;
            }
            if (failed[mask]) {
                return false;
            }

            for (int i = 0; i < n; ++i) {
                if (mask & (1 << i)) {
                    continue;
                }
                if (curSum + nums[i] > target) {
                    continue;
                }
                // Skip duplicate values at the same bucket slot
                if (i > 0 && nums[i] == nums[i - 1] && !(mask & (1 << (i - 1)))) {
                    continue;
                }

                int nextSum = (curSum + nums[i] == target) ? 0 : (curSum + nums[i]);
                if (self(self, mask | (1 << i), nextSum)) {
                    return true;
                }

                // If placing nums[i] into a fresh empty bucket failed, no bucket order works
                if (curSum == 0) {
                    break;
                }
            }

            failed[mask] = 1;
            return false;
        };

        return dfs(dfs, 0, 0);
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {4, 3, 2, 3, 5, 2, 1}`, `k = 4` (`totalSum = 20`, `target = 5`)

- Sorted descending: `{5, 4, 3, 3, 2, 2, 1}`.
- Bucket 1 (`curSum = 0`): picks `5` (`nextSum = 0`, mask `0000001`).
- Bucket 2 (`curSum = 0`): picks `4` (`curSum = 4`), skips `3, 3, 2, 2` (`> 5`), picks `1` (`nextSum = 0`, mask `1000011`).
- Bucket 3 (`curSum = 0`): picks `3` (`curSum = 3`), picks `2` (`nextSum = 0`, mask `1010111`).
- Bucket 4 (`curSum = 0`): picks remaining `3` and `2` (`mask == 1111111`) $\rightarrow$ returns `true`!

**Final Output:** `true`

### 4. Why This Works

Because all buckets share identical capacity `target`, `curSum` is strictly `sum(used) mod target`, making `mask` a complete DP state; combining `failed[mask]` memoization with `curSum == 0` symmetry breaking eliminates factorial bucket permutations.

### 5. Important Edge Cases & Follow-Ups

- **`k == 1`:** `target = totalSum`, fills single bucket immediately and returns `true`.
- **Element strictly greater than `target`:** Caught immediately after sorting by `if (nums[0] > target) return false;`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \cdot 2^n)$ | Each of the $2^n$ subset masks is expanded at most once across $n$ candidate transitions. |
| **Space** | $O(2^n)$ | Memoization table `failed` of size $2^n$ plus $O(n)$ recursion depth ($n \le 16$). |

> **Interview Pattern:** Bitmask Dead-End Memoization (`failed[mask]`) + Descending Sort + `if (curSum == 0) break;` Symmetry Pruning.
