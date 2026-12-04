---
title: Subarray Sum Equals K
order: 13
subsection: Prefix Sums and Remainders
difficulty: Medium
leetcode: https://leetcode.com/problems/subarray-sum-equals-k/
tags: [dsa, cpp, hashing, prefix-sum, hash-map]
---

# LeetCode 560 — Subarray Sum Equals K

**LeetCode:** [Subarray Sum Equals K](https://leetcode.com/problems/subarray-sum-equals-k/)

## Problem

Given an integer array `nums` (which **may contain negative numbers and zeroes**) and an integer `k`, return the total number of contiguous subarrays whose sum equals `k`.

**Example:**
```text
Input:  nums = {1, 2, 3}, k = 3
Output: 2
Explanation: The subarrays {1, 2} (indices 0..1) and {3} (index 2) both sum to 3.
```

---

## Optimal Approach: Prefix Sum Frequency Hash Map (`currSum - k`)

### 1. Core Intuition

Because `nums` can contain negative numbers, sliding window monotonicity breaks down. Instead, let $P[i]$ be the prefix sum of `nums[0..i]`. A contiguous subarray `nums[j + 1 .. i]` has sum equal to `k` if and only if:
$$P[i] - P[j] = k \iff P[j] = P[i] - k$$

Maintain an `unordered_map<long long, int> prefixCount` storing how many times each prefix sum has occurred so far:
1. Seed `prefixCount[0] = 1` to account for subarrays starting at index `0` (`P[i] == k`).
2. At each element, update `currSum += x`, add `prefixCount[currSum - k]` to `count`, and then increment `++prefixCount[currSum]`.

### 2. Optimal C++ Solution

```cpp
#include <unordered_map>
#include <vector>
using namespace std;

class Solution {
public:
    int subarraySum(vector<int>& nums, int k) {
        unordered_map<long long, int> prefixCount;
        prefixCount.reserve(nums.size() + 1);
        prefixCount[0] = 1;  // Empty prefix has sum 0

        long long currSum = 0;
        int count = 0;

        for (int x : nums) {
            currSum += x;

            auto it = prefixCount.find(currSum - k);
            if (it != prefixCount.end()) {
                count += it->second;
            }

            ++prefixCount[currSum];
        }

        return count;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 2, 3}`, `k = 3`  
**Initially:** `prefixCount = {0: 1}`, `currSum = 0`, `count = 0`

- **`x = 1`:** `currSum = 1`. Query `1 - 3 = -2` (miss). Update `prefixCount = {0: 1, 1: 1}`.
- **`x = 2`:** `currSum = 3`. Query `3 - 3 = 0` (hit, freq `1`) $\rightarrow$ `count = 1`. Update `prefixCount = {0: 1, 1: 1, 3: 1}`.
- **`x = 3`:** `currSum = 6`. Query `6 - 3 = 3` (hit, freq `1`) $\rightarrow$ `count = 2`. Update `prefixCount = {0: 1, 1: 1, 3: 1, 6: 1}`.

**Final Output:** `2`

### 4. Why This Works

Every subarray `[j + 1 .. i]` corresponds bijectively to a pair of prefix sums `(P[j], P[i])` with `j < i`. Querying `prefixCount[currSum - k]` *before* inserting `currSum` ensures we only match strictly earlier prefix endpoints `j < i`.

### 5. Important Edge Cases

- **`k == 0`:** Querying `currSum - 0` *before* `++prefixCount[currSum]` prevents counting empty zero-length subarrays (`j == i`).
- **Zeroes & negatives creating duplicate prefix sums:** `nums = {1, -1, 1, -1}, k = 0` $\rightarrow$ `prefixCount[0]` grows `1 -> 2 -> 3`, accurately counting overlapping zero-sum subarrays.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single pass over `nums` with $O(1)$ average hash map lookup and insertion. |
| **Space** | $O(n)$ | Stores up to `n + 1` distinct prefix sums in `prefixCount`. |

> **Interview Pattern:** Prefix Sum Frequency Counting (`count += mp[currSum - k]`). Always initialize `mp[0] = 1` and query `currSum - k` **before** incrementing `mp[currSum]`.
