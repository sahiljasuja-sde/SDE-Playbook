---
title: Number of Longest Increasing Subsequence
order: 1047
difficulty: Medium
leetcode: https://leetcode.com/problems/number-of-longest-increasing-subsequence/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, lis]
subsection: "Dynamic Programming - Longest Increasing Subsequence"
---

# LeetCode 673 — Number of Longest Increasing Subsequence

**LeetCode:** [Number of Longest Increasing Subsequence](https://leetcode.com/problems/number-of-longest-increasing-subsequence/)

## Problem

Given an integer array `nums`, return *the number of longest increasing subsequences*. **Notice** that the sequence has to be **strictly** increasing.

**Example:**
```text
Input:  nums = {1, 3, 5, 4, 7}
Output: 2
Explanation: Two strictly increasing subsequences of max length 4: {1, 3, 4, 7} and {1, 3, 5, 7}.
```

---

## Optimal Approach: Dual-Array (Length + Multiplicity) LIS DP ($O(n^2)$)

### 1. Core Intuition

Maintain two parallel arrays of length `n` (both initialized to `1`):
- `len[i]`: maximum length of a strictly increasing subsequence **ending at index `i`**.
- `cnt[i]`: number of distinct strictly increasing subsequences of length `len[i]` **ending at index `i`**.

For each pair `0 <= j < i` with `nums[j] < nums[i]`:
1. **Strictly longer path found (`len[j] + 1 > len[i]`):** Update `len[i] = len[j] + 1` and inherit the count `cnt[i] = cnt[j]`.
2. **Tied maximum length (`len[j] + 1 == len[i]`):** Accumulate additional paths `cnt[i] += cnt[j]`.

Finally, sum `cnt[i]` across all indices `i` where `len[i] == maxLen`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int findNumberOfLIS(vector<int>& nums) {
        int n = static_cast<int>(nums.size());
        vector<int> len(n, 1);
        vector<int> cnt(n, 1);

        int maxLen = 1;

        for (int i = 1; i < n; ++i) {
            for (int j = 0; j < i; ++j) {
                if (nums[j] < nums[i]) {
                    if (len[j] + 1 > len[i]) {
                        len[i] = len[j] + 1;
                        cnt[i] = cnt[j];
                    } else if (len[j] + 1 == len[i]) {
                        cnt[i] += cnt[j];
                    }
                }
            }
            maxLen = max(maxLen, len[i]);
        }

        int totalWays = 0;
        for (int i = 0; i < n; ++i) {
            if (len[i] == maxLen) {
                totalWays += cnt[i];
            }
        }

        return totalWays;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 3, 5, 4, 7}`

- Init: `len = {1, 1, 1, 1, 1}`, `cnt = {1, 1, 1, 1, 1}`.
- `i = 1 (3)`: `j = 0 (1 < 3)` $\rightarrow$ `len[1] = 2, cnt[1] = 1`.
- `i = 2 (5)`: `j = 0 -> len = 2`, `j = 1 -> len[2] = 3, cnt[2] = 1`.
- `i = 3 (4)`: `j = 0 -> len = 2`, `j = 1 -> len[3] = 3, cnt[3] = 1`.
- `i = 4 (7)`:
  - `j = 2 (5 < 7)`: `len[4] = 4, cnt[4] = 1`.
  - `j = 3 (4 < 7)`: `len[3] + 1 == 4 == len[4]` $\rightarrow$ `cnt[4] += cnt[3] = 2`.
- `maxLen = 4` $\rightarrow$ `totalWays = cnt[4] = 2`.

**Final Output:** `2`

### 4. Why This Works

Every strictly increasing subsequence ending at `i` of length `L > 1` has a unique penultimate element at some `j < i` with `len[j] = L - 1`, so partitioning by `j` counts every optimal subsequence once.

### 5. Important Edge Cases & Follow-Ups

- **All equal elements (`nums = {2, 2, 2, 2, 2}`):** `maxLen = 1`, `cnt = {1, 1, 1, 1, 1}`, summing all `cnt[i]` with `len[i] == 1` returns `5`.
- **Follow-up — $O(n \log n)$ Segment Tree / Fenwick Tree:** Coordinate-compress `nums` and store `(maxLength, count)` monoid pairs in a Binary Indexed Tree to answer prefix queries in $O(\log n)$ per element.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n^2)$ | Pairwise comparison over all `0 <= j < i < n`. |
| **Space** | $O(n)$ | Two 1D arrays `len` and `cnt` of size `n`. |

> **Interview Pattern:** Optimal-Value + Optimal-Count Coupled DP (`if (better) { best = cand; ways = prevWays; } else if (equal) { ways += prevWays; }`).
