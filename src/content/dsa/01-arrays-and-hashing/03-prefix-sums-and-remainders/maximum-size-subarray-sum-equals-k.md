---
title: Maximum Size Subarray Sum Equals k
order: 17
subsection: Prefix Sums and Remainders
difficulty: Medium
leetcode: https://leetcode.com/problems/maximum-size-subarray-sum-equals-k/
tags: [dsa, cpp, hashing, prefix-sum, hash-map]
---

# LeetCode 325 — Maximum Size Subarray Sum Equals k

**LeetCode:** [Maximum Size Subarray Sum Equals k](https://leetcode.com/problems/maximum-size-subarray-sum-equals-k/)

## Problem

Given an integer array `nums` (which **may contain negative numbers**) and an integer `k`, return the **maximum length** of a contiguous subarray that sums to `k`. If there is none, return `0`.

**Example:**
```text
Input:  nums = {1, -1, 5, -2, 3}, k = 3
Output: 4
Explanation: The subarray {1, -1, 5, -2} sums to 3 and has length 4.
```

---

## Optimal Approach: Prefix Sum to Earliest-Index Hash Map

### 1. Core Intuition

Unlike **Subarray Sum Equals K** (which *counts* all matching subarrays using a frequency map), here we want the **longest** subarray summing to `k`:
- Store `firstIdx[prefixSum] = i` **only the first time** `prefixSum` appears (`firstIdx.emplace(prefixSum, i)`).
- At index `i`, check if `prefixSum - k` exists in `firstIdx`; if so, `i - it->second` is the longest valid subarray ending at `i`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

class Solution {
public:
    int maxSubArrayLen(vector<int>& nums, int k) {
        unordered_map<long long, int> firstIdx;
        firstIdx.reserve(nums.size() + 1);
        firstIdx[0] = -1;

        long long prefixSum = 0;
        int maxLen = 0;

        for (int i = 0; i < static_cast<int>(nums.size()); ++i) {
            prefixSum += nums[i];

            auto it = firstIdx.find(prefixSum - k);
            if (it != firstIdx.end()) {
                maxLen = max(maxLen, i - it->second);
            }

            // Keep only the earliest index for each prefix sum to maximize length
            firstIdx.emplace(prefixSum, i);
        }

        return maxLen;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, -1, 5, -2, 3}`, `k = 3`  
**Initially:** `firstIdx = {0: -1}`, `prefixSum = 0`, `maxLen = 0`

- **`i = 0` (`1`):** `prefixSum = 1`, lookup `-2` (miss), insert `1 -> 0`.
- **`i = 1` (`-1`):** `prefixSum = 0`, lookup `-3` (miss), `0` already in `firstIdx` (keep `-1`).
- **`i = 2` (`5`):** `prefixSum = 5`, lookup `2` (miss), insert `5 -> 2`.
- **`i = 3` (`-2`):** `prefixSum = 3`, lookup `0` (hit at `-1`!) $\rightarrow$ `maxLen = max(0, 3 - (-1)) = 4`, insert `3 -> 3`.
- **`i = 4` (`3`):** `prefixSum = 6`, lookup `3` (hit at `3`) $\rightarrow$ `maxLen = max(4, 4 - 3) = 4`, insert `6 -> 4`.

**Final Output:** `4`

### 4. Why This Works

`unordered_map::emplace` inserts `(prefixSum, i)` only if `prefixSum` is not already present, ensuring `firstIdx[val]` always points to the leftmost index achieving `val`.

### 5. Important Edge Cases

- **32-bit prefix sum overflow:** `nums.size() <= 2 * 10^5` and `|nums[i]| <= 10^4` fits in 32-bit, while `long long` prevents overflow on arbitrary integer inputs.
- **No subarray sums to `k`:** Returns `0`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass over `nums` with $O(1)$ average hash map lookups. |
| **Space** | $O(n)$ | Stores earliest index for each distinct prefix sum. |

> **Interview Pattern:** Count vs. Max-Length Prefix Map. To **count** subarrays with sum $K$, map `prefixSum -> frequency`; to **maximize length** with sum $K$, map `prefixSum -> earliest_index` using `emplace`.
