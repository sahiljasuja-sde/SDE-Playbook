---
title: Longest Increasing Subsequence
order: 16
difficulty: Medium
leetcode: https://leetcode.com/problems/longest-increasing-subsequence/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, lis, binary-search]
subsection: "Dynamic Programming - Longest Increasing Subsequence"
---

# LeetCode 300 — Longest Increasing Subsequence

**LeetCode:** [Longest Increasing Subsequence](https://leetcode.com/problems/longest-increasing-subsequence/)

## Problem

Given an integer array `nums`, return *the length of the longest **strictly increasing subsequence***.

**Example:**
```text
Input:  nums = {10, 9, 2, 5, 3, 7, 101, 18}
Output: 4
Explanation: The longest strictly increasing subsequence is {2, 3, 7, 101}, which has length 4.
```

---

## Optimal Approach: Patience Sorting Greedy Tails + Binary Search ($O(n \log n)$)

### 1. Core Intuition

Standard DP (`dp[i] = 1 + max_{j < i, nums[j] < nums[i]} dp[j]`) takes $O(n^2)$ time. To optimize to $O(n \log n)$, maintain an array `tails` where `tails[k]` stores the **smallest possible tail element** of any strictly increasing subsequence of length `k + 1` seen so far:
- `tails` is guaranteed to remain **strictly increasing**, allowing binary search via `lower_bound(tails.begin(), tails.end(), x)` (first element `>= x`).
- If `it == tails.end()`, `x` extends the longest subsequence (`tails.push_back(x)`).
- Otherwise, replacing `*it = x` lowers the tail threshold for length `(it - tails.begin()) + 1`, making it easier for future elements to extend it without changing `tails.size()`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int lengthOfLIS(vector<int>& nums) {
        vector<int> tails;
        tails.reserve(nums.size());

        for (int x : nums) {
            auto it = lower_bound(tails.begin(), tails.end(), x);
            if (it == tails.end()) {
                tails.push_back(x);
            } else {
                *it = x;
            }
        }

        return static_cast<int>(tails.size());
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {10, 9, 2, 5, 3, 7, 101, 18}`

- `x = 10`: `tails = {10}`.
- `x = 9`: `lower_bound(9)` replaces `10` $\rightarrow$ `tails = {9}`.
- `x = 2`: `lower_bound(2)` replaces `9` $\rightarrow$ `tails = {2}`.
- `x = 5`: `5 > 2` $\rightarrow$ `tails = {2, 5}`.
- `x = 3`: `lower_bound(3)` replaces `5` $\rightarrow$ `tails = {2, 3}`.
- `x = 7`: `7 > 3` $\rightarrow$ `tails = {2, 3, 7}`.
- `x = 101`: `101 > 7` $\rightarrow$ `tails = {2, 3, 7, 101}`.
- `x = 18`: `lower_bound(18)` replaces `101` $\rightarrow$ `tails = {2, 3, 7, 18}`.
- `tails.size()` = `4`.

**Final Output:** `4`

### 4. Why This Works

Note that `tails` does **not** necessarily hold the actual LIS elements (e.g., if `1` appeared after `18`, `tails` would become `{1, 3, 7, 18}`), but its length `tails.size()` is provably invariant to the exact maximum LIS length.

### 5. Important Edge Cases & Follow-Ups

- **Duplicate elements (`nums = {7, 7, 7, 7}`):** `lower_bound` finds the existing `7` and overwrites `*it = 7` in place, keeping `tails.size() = 1` for strictly increasing order.
- **Non-decreasing variant (`<=`):** Replace `lower_bound` with `upper_bound` (see LC 1964).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \log n)$ | Performs one binary search over `tails` (length $\le n$) per element. |
| **Space** | $O(n)$ | Stores the `tails` array of at most `n` integers. |

> **Interview Pattern:** Patience Sorting (`lower_bound(tails, x)` for strictly increasing `<`, `upper_bound(tails, x)` for non-decreasing `<=`).
