---
title: Subarray Sum Equals K
order: 4
subsection: "Arrays & Hashing"
difficulty: Medium
leetcode: https://leetcode.com/problems/subarray-sum-equals-k/
tags: [dsa, cpp, faang-160, arrays, prefix-sum, hash-map]
---

# LeetCode 560 — Subarray Sum Equals K

**LeetCode:** [Subarray Sum Equals K](https://leetcode.com/problems/subarray-sum-equals-k/)

## Problem

Given an array of integers `nums` (which may include negative numbers and zeroes) and an integer `k`, return the **total number of continuous subarrays** whose sum equals `k`.

**Example:**
```text
Input:  nums = {1, 2, 3}, k = 3
Output: 2
Explanation: Subarrays {1, 2} and {3} each sum to 3.
```

---

## Optimal Approach: Running Prefix Sum + Frequency Hash Map

### 1. Core Intuition

Let $P[j]$ be the prefix sum of `nums[0..j]`. The contiguous subarray `nums[i..j]` sums to $k$ **if and only if**:
$$P[j] - P[i - 1] = k \iff P[i - 1] = P[j] - k$$

1. Seed `prefixFreq[0] = 1` (representing the empty prefix before index `0`).
2. Maintain `long long currSum = 0` as you scan `nums`:
   - Look up `currSum - k` in `prefixFreq` and add its frequency to `count`.
   - Increment `++prefixFreq[currSum]`.

### 2. Optimal C++ Solution

```cpp
#include <unordered_map>
#include <vector>
using namespace std;

class Solution {
public:
    int subarraySum(vector<int>& nums, int k) {
        unordered_map<long long, int> prefixFreq;
        prefixFreq.reserve(nums.size() + 1);
        prefixFreq[0] = 1;

        long long currSum = 0;
        int count = 0;

        for (int num : nums) {
            currSum += num;
            if (auto it = prefixFreq.find(currSum - k); it != prefixFreq.end()) {
                count += it->second;
            }
            ++prefixFreq[currSum];
        }

        return count;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 2, 3}`, `k = 3`

- Init: `prefixFreq = {0: 1}`, `currSum = 0`, `count = 0`.
- `num = 1`: `currSum = 1`, `1 - 3 = -2` (0) $\rightarrow$ `prefixFreq[1] = 1`.
- `num = 2`: `currSum = 3`, `3 - 3 = 0` (`+1` $\rightarrow$ `count = 1`) $\rightarrow$ `prefixFreq[3] = 1`.
- `num = 3`: `currSum = 6`, `6 - 3 = 3` (`+1` $\rightarrow$ `count = 2`) $\rightarrow$ `prefixFreq[6] = 1`.

**Final Output:** `2`

### 4. Why This Works

Querying `currSum - k` **before** incrementing `prefixFreq[currSum]` prevents empty zero-length subarrays from being counted when `k == 0`.

### 5. Important Edge Cases & Follow-Ups

- **Negative elements & `k = 0` (`{0, 0}`, `k = 0`):** `prefixFreq[0]` grows `1 -> 2 -> 3`, yielding `1 + 2 = 3` non-empty subarrays.
- **Follow-up — Why sliding window fails:** Negative numbers break window sum monotonicity (shrinking the left boundary can *increase* the sum). If all numbers are strictly positive, a two-pointer sliding window solves this in $O(n)$ time and $O(1)$ space.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ average | Single linear scan with $O(1)$ average hash map operations. |
| **Space** | $O(n)$ | `prefixFreq` stores at most $n + 1$ distinct prefix sums. |

> **Interview Pattern:** Prefix-Sum Difference Frequency Map (`count += freq[currSum - k]`). Canonical $O(n)$ replacement whenever negative values disqualify sliding windows.
