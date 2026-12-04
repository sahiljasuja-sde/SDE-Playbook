---
title: Split Array Largest Sum
order: 34
subsection: "Binary Search"
difficulty: Hard
leetcode: https://leetcode.com/problems/split-array-largest-sum/
tags: [dsa, cpp, faang-160, binary-search, greedy, dynamic-programming]
---

# LeetCode 410 — Split Array Largest Sum

**LeetCode:** [Split Array Largest Sum](https://leetcode.com/problems/split-array-largest-sum/)

## Problem

Given an integer array `nums` of non-negative integers and an integer `k`, split `nums` into `k` non-empty continuous subarrays such that the **largest sum among these `k` subarrays is minimized**. Return this minimized largest sum.

**Example:**
```text
Input:  nums = {7, 2, 5, 10, 8}, k = 2
Output: 18
Explanation: Splitting into {7, 2, 5} (sum 14) and {10, 8} (sum 18) minimizes the maximum subarray sum to 18.
```

---

## Optimal Approach: Min-Max Binary Search + Greedy Subarray Partitioning

### 1. Core Intuition

Notice the structural equivalence with **LeetCode 1011 (Capacity To Ship Packages Within D Days)**:
- Any valid maximum subarray sum `limit` lies in `[max(nums), sum(nums)]`.
- Given a candidate cap `limit`, greedily accumulate elements into the current subarray until adding `nums[i]` would exceed `limit`, at which point start a new subarray. If total subarrays created is `<= k`, we can split into `k` subarrays (by further splitting any multi-element subarray if fewer than `k` were used) with every sum `<= limit`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

class Solution {
    static bool canSplit(const vector<int>& nums, long long maxAllowed, int k) {
        int subarrays = 1;
        long long currSum = 0;

        for (int num : nums) {
            if (currSum + num > maxAllowed) {
                ++subarrays;
                currSum = num;
                if (subarrays > k) return false;
            } else {
                currSum += num;
            }
        }

        return true;
    }

public:
    int splitArray(vector<int>& nums, int k) {
        long long l = *max_element(nums.begin(), nums.end());
        long long r = accumulate(nums.begin(), nums.end(), 0LL);

        while (l < r) {
            long long mid = l + (r - l) / 2;
            if (canSplit(nums, mid, k)) {
                r = mid;
            } else {
                l = mid + 1;
            }
        }

        return static_cast<int>(l);
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {7, 2, 5, 10, 8}`, `k = 2`

- Bounds: `l = 10`, `r = 32`.
- `mid = 21`: `{7,2,5} (14)`, `{10,8} (18)` $\rightarrow$ `2 <= 2` $\rightarrow$ `r = 21`.
- `mid = 15`: `{7,2,5} (14)`, `{10} (10)`, `{8} (8)` $\rightarrow$ `3 > 2` $\rightarrow$ `l = 16`.
- `mid = 18`: `{7,2,5} (14)`, `{10,8} (18)` $\rightarrow$ `2 <= 2` $\rightarrow$ `r = 18`.
- `mid = 16, 17`: require `3 > 2` subarrays $\rightarrow$ `l` advances to `18`.
- Loop ends (`l == r == 18`) $\rightarrow$ returns `18`.

**Final Output:** `18`

### 4. Why This Works

Non-negativity of `nums` ensures prefix subarray sums never decrease as elements are added, making the greedy partition count monotonically non-increasing in `maxAllowed`.

### 5. Important Edge Cases & Follow-Ups

- **Contains zeroes (`nums = {1, 0, 0, 1}, k = 2`):** `subarrays <= k` still holds because zero-sum subarrays can always be split further without raising any subarray sum.
- **Follow-up — Dynamic Programming alternative:** $O(k \cdot n^2)$ DP works even if `nums` contains negative values where greedy monotonicity breaks.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \log(\Sigma \text{nums}))$ | Performs $O(\log(\Sigma \text{nums}))$ binary search steps with an $O(n)$ greedy check per step. |
| **Space** | $O(1)$ | Uses only scalar counters and `long long` bounds. |

> **Interview Pattern:** Minimize-the-Maximum Predicate Binary Search (`canSplit(mid) ? r = mid : l = mid + 1`). Canonical formulation for Book Allocation, Painter's Partition, and Split Array Largest Sum.
