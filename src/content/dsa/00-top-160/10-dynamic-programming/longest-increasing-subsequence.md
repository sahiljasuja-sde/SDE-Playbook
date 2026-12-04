---
title: Longest Increasing Subsequence
order: 113
subsection: "Dynamic Programming"
difficulty: Medium
leetcode: https://leetcode.com/problems/longest-increasing-subsequence/
tags: [dsa, cpp, faang-160, dynamic-programming, binary-search, arrays]
---

# LeetCode 300 — Longest Increasing Subsequence

**LeetCode:** [Longest Increasing Subsequence](https://leetcode.com/problems/longest-increasing-subsequence/)

## Problem

Given an integer array `nums`, return the **length of the longest strictly increasing subsequence**. Can you design an algorithm that runs in **$O(n \log n)$** time complexity?

**Example:**
```text
Input:  nums = {10, 9, 2, 5, 3, 7, 101, 18}
Output: 4
Explanation: The longest increasing subsequence is {2, 3, 7, 101}, therefore the length is 4.
```

---

## Optimal Approach: Patience Sorting Tail-Array + `std::lower_bound` ($O(n \log n)$)

### 1. Core Intuition

Maintain a strictly increasing array `tails`, where `tails[k]` stores the **smallest possible ending value** of any strictly increasing subsequence of length `k + 1` seen so far:
1. For each `x` in `nums`:
   - Binary search `tails` using `lower_bound(tails.begin(), tails.end(), x)` to find the **first element `>= x`**.
   - If `it == tails.end()` (`x` is strictly greater than all current tails), extend the longest subsequence: `tails.push_back(x)`.
   - Otherwise, overwrite `*it = x`—lowering the tail value for that length makes it strictly easier for future elements to extend it!
2. Return `static_cast<int>(tails.size())`.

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

- `10` $\rightarrow$ `tails = {10}`
- `9` $\rightarrow$ replaces `10` $\rightarrow$ `tails = {9}`
- `2` $\rightarrow$ replaces `9` $\rightarrow$ `tails = {2}`
- `5` $\rightarrow$ appends $\rightarrow$ `tails = {2, 5}`
- `3` $\rightarrow$ replaces `5` $\rightarrow$ `tails = {2, 3}`
- `7` $\rightarrow$ appends $\rightarrow$ `tails = {2, 3, 7}`
- `101` $\rightarrow$ appends $\rightarrow$ `tails = {2, 3, 7, 101}`
- `18` $\rightarrow$ replaces `101` $\rightarrow$ `tails = {2, 3, 7, 18}`
- `tails.size() = 4`.

**Final Output:** `4`

### 4. Why This Works

`tails` is guaranteed to remain strictly sorted at every step, enabling $O(\log n)$ binary search per element while preserving the exact maximum achievable LIS length (note that `tails` records optimal minimal tails per length, not necessarily the actual subsequence elements themselves).

### 5. Important Edge Cases & Follow-Ups

- **Strictly increasing vs. non-decreasing (`<=`):** Use `std::lower_bound` (first `>= x`) for **strictly increasing** subsequences so equal values overwrite themselves rather than lengthening `tails`; use `std::upper_bound` (first `> x`) if equal elements are allowed.
- **Follow-up — Russian Doll Envelopes (LC 354):** Sort envelopes by `width` ascending and `height` **descending** (to prevent same-width envelopes from chaining), then run this exact 1D LIS on `heights` in $O(n \log n)$ time!

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \log n)$ | Executes $n$ `lower_bound` binary searches over a sorted array of size $\le n$. |
| **Space** | $O(n)$ | `tails` vector holds at most $n$ elements. |

> **Interview Pattern:** Patience Sorting + `std::lower_bound` (`*it = x`). Know both the $O(n^2)$ DP formulation (useful when reconstructing paths or counting all LIS in LC 673) and this $O(n \log n)$ optimization.
