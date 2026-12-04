---
title: Split Array Largest Sum
order: 17
subsection: Binary Search
difficulty: Hard
leetcode: https://leetcode.com/problems/split-array-largest-sum/
tags: [dsa, cpp, binary-search, binary-search-on-answer, greedy]
---

# LeetCode 410 — Split Array Largest Sum

**LeetCode:** [Split Array Largest Sum](https://leetcode.com/problems/split-array-largest-sum/)

## Problem

Given an integer array `nums` and an integer `k`, split `nums` into `k` non-empty contiguous subarrays such that the largest sum among these `k` subarrays is **minimized**. Return that minimized largest sum.

**Example:**
```text
Input:  nums = {7, 2, 5, 10, 8}, k = 2
Output: 18
Explanation: Split into {7, 2, 5} (sum 14) and {10, 8} (sum 18); the largest sum is 18.
```

---

## Optimal Approach: Binary Search on Maximum Subarray Sum (Painter's Partition)

### 1. Core Intuition

This is mathematically identical to **Capacity To Ship Packages Within D Days** and the classic **Painter's Partition Problem**:
- **Search Space:** `[max(nums), sum(nums)]`.
- **Predicate `canSplit(maxAllowed)`:** Greedily accumulate elements into the current subarray until adding `nums[i]` exceeds `maxAllowed`, then start a new subarray. Return `subarraysUsed <= k`.
- Note: Even if `subarraysUsed < k`, we can always split existing subarrays further (since `k <= nums.size()`) without increasing any subarray's sum!

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

class Solution {
    bool canSplit(const vector<int>& nums, long long maxAllowed, int k) {
        int subarrays = 1;
        long long currentSum = 0;

        for (int x : nums) {
            if (currentSum + x > maxAllowed) {
                ++subarrays;
                currentSum = x;
                if (subarrays > k) return false;
            } else {
                currentSum += x;
            }
        }

        return true;
    }

public:
    int splitArray(vector<int>& nums, int k) {
        long long low = *max_element(nums.begin(), nums.end());
        long long high = accumulate(nums.begin(), nums.end(), 0LL);

        while (low < high) {
            long long mid = low + (high - low) / 2;

            if (canSplit(nums, mid, k)) {
                high = mid;
            } else {
                low = mid + 1;
            }
        }

        return static_cast<int>(low);
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {7, 2, 5, 10, 8}`, `k = 2`  
**Bounds:** `low = 10, high = 32`

- **Step 1:** `mid = 21` $\rightarrow$ `{7, 2, 5} = 14`, `{10, 8} = 18` $\rightarrow$ `2 subarrays <= 2` $\rightarrow$ `high = 21`.
- **Step 2:** `mid = 15` $\rightarrow$ `{7, 2, 5} = 14`, `{10} = 10`, `{8} = 8` $\rightarrow$ `3 subarrays > 2` $\rightarrow$ `low = 16`.
- **Step 3:** `mid = 18` $\rightarrow$ `{7, 2, 5} = 14`, `{10, 8} = 18` $\rightarrow$ `2 subarrays <= 2` $\rightarrow$ `high = 18`.
- **Step 4:** `mid = 17` $\rightarrow$ `3 subarrays > 2` $\rightarrow$ `low = 18`.
- **Termination:** `low == high == 18` $\rightarrow$ return `18`.

### 4. Why This Works

Outperforms the $O(n^2 \cdot k)$ DP approach by converting the optimization problem ("minimize the maximum subarray sum across $k$ partitions") into a $O(n)$ greedy decision check inside a logarithmic search.

### 5. Important Edge Cases

- **Array containing zeroes:** `nums = {0, 0, 0}, k = 2` $\rightarrow$ `low = 0, high = 0`, immediately returns `0`.
- **Large sum overflow:** `nums.size() <= 1000` and `nums[i] <= 10^6` fits in `int`, but using `long long` guarantees safety against larger constraints.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \log(\Sigma \text{nums}))$ | Binary search over sum range with $O(n)$ greedy validation per step. |
| **Space** | $O(1)$ | Constant scalar variables. |

&gt; **Interview Pattern:** Minimax Contiguous Partitioning. "Minimize the maximum sum when splitting into $k$ contiguous parts" always reduces to `low = max(arr)`, `high = sum(arr)`, and a greedy count check.
