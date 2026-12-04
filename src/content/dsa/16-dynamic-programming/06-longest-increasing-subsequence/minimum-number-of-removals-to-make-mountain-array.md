---
title: Minimum Number of Removals to Make Mountain Array
order: 1053
difficulty: Hard
leetcode: https://leetcode.com/problems/minimum-number-of-removals-to-make-mountain-array/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, lis, binary-search]
subsection: "Dynamic Programming - Longest Increasing Subsequence"
---

# LeetCode 1671 — Minimum Number of Removals to Make Mountain Array

**LeetCode:** [Minimum Number of Removals to Make Mountain Array](https://leetcode.com/problems/minimum-number-of-removals-to-make-mountain-array/)

## Problem

You may recall that an array `arr` is a **mountain array** if and only if:
- `arr.length >= 3`
- There exists some index `i` (`0 < i < arr.length - 1`) such that `arr[0] < arr[1] < ... < arr[i - 1] < arr[i]` and `arr[i] > arr[i + 1] > ... > arr[arr.length - 1]`.

Given an integer array `nums`, return *the **minimum** number of elements to remove to make `nums` a **mountain array***.

**Example:**
```text
Input:  nums = {2, 1, 1, 5, 6, 2, 3, 1}
Output: 3
Explanation: Keep bitonic subsequence {1, 5, 6, 3, 1} (length 5) -> remove 8 - 5 = 3 elements.
```

---

## Optimal Approach: Bidirectional $O(n \log n)$ Patience LIS (Bitonic Subsequence)

### 1. Core Intuition

Minimizing removals is equivalent to finding the **longest bitonic subsequence** with a strictly rising left slope and strictly falling right slope:
1. **Left-to-right LIS (`lisLeft[i]`):** Length of longest strictly increasing subsequence **ending at `i`**, computed in $O(n \log n)$ via `lower_bound`.
2. **Right-to-left LIS (`lisRight[i]`):** Length of longest strictly decreasing subsequence **starting at `i`** (equivalently, LIS ending at `i` when scanning `n - 1` down to `0`), also in $O(n \log n)$.
3. **Peak Validation (`lisLeft[i] > 1 && lisRight[i] > 1`):** A valid mountain peak must have **at least one smaller element on its left** AND **at least one smaller element on its right** (preventing monotonic arrays from qualifying as mountains!).
4. Maximize `maxMountain = max(maxMountain, lisLeft[i] + lisRight[i] - 1)` and return `n - maxMountain`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int minimumMountainRemovals(vector<int>& nums) {
        int n = static_cast<int>(nums.size());
        vector<int> lisLeft(n, 1);
        vector<int> lisRight(n, 1);

        // Pass 1: LIS ending at each index i (left -> right)
        vector<int> tails;
        tails.reserve(n);
        for (int i = 0; i < n; ++i) {
            auto it = lower_bound(tails.begin(), tails.end(), nums[i]);
            int idx = static_cast<int>(it - tails.begin());
            if (it == tails.end()) {
                tails.push_back(nums[i]);
            } else {
                *it = nums[i];
            }
            lisLeft[i] = idx + 1;
        }

        // Pass 2: LDS starting at each index i (right -> left LIS)
        tails.clear();
        for (int i = n - 1; i >= 0; --i) {
            auto it = lower_bound(tails.begin(), tails.end(), nums[i]);
            int idx = static_cast<int>(it - tails.begin());
            if (it == tails.end()) {
                tails.push_back(nums[i]);
            } else {
                *it = nums[i];
            }
            lisRight[i] = idx + 1;
        }

        int maxMountainLen = 0;
        for (int i = 1; i < n - 1; ++i) {
            if (lisLeft[i] > 1 && lisRight[i] > 1) {
                maxMountainLen = max(maxMountainLen, lisLeft[i] + lisRight[i] - 1);
            }
        }

        return n - maxMountainLen;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {2, 1, 1, 5, 6, 2, 3, 1}` (`n = 8`)

- `lisLeft  = {1, 1, 1, 2, 3, 2, 3, 1}`
- `lisRight = {2, 1, 1, 3, 3, 2, 2, 1}`
- Valid peaks (`lisLeft[i] > 1 && lisRight[i] > 1`):
  - `i = 3 (5)`: `2 + 3 - 1 = 4`.
  - `i = 4 (6)`: `3 + 3 - 1 = 5` (`maxMountainLen = 5`).
  - `i = 5 (2)`: `2 + 2 - 1 = 3`.
  - `i = 6 (3)`: `3 + 2 - 1 = 4`.
- Minimum removals = `8 - 5 = 3`.

**Final Output:** `3`

### 4. Why This Works

Subtracting `1` in `lisLeft[i] + lisRight[i] - 1` avoids double-counting the shared peak `nums[i]`, while requiring both `lisLeft[i] > 1` and `lisRight[i] > 1` guarantees a true interior peak (`0 < i < n - 1`).

### 5. Important Edge Cases & Follow-Ups

- **Prefix/suffix monotonic spike (`nums = {9, 8, 1, 7, 6, 5, 4, 3, 2, 1}`):** At index `0` (`9`), `lisLeft[0] = 1`—without the `lisLeft[i] > 1` guard, `{9, 7, 6, 5, 4, 3, 2, 1}` (purely decreasing) would falsely be treated as a mountain!

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \log n)$ | Two linear patience-sorting passes with $O(\log n)$ binary search per element. |
| **Space** | $O(n)$ | Stores `lisLeft`, `lisRight`, and `tails` vectors of length `n`. |

> **Interview Pattern:** Bidirectional Patience LIS (`lisLeft[i] + lisRight[i] - 1` subject to `lisLeft[i] > 1 && lisRight[i] > 1`).
