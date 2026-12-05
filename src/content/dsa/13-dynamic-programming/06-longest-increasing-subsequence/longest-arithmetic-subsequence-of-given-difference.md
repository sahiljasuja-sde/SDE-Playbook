---
title: Longest Arithmetic Subsequence of Given Difference
order: 1050
difficulty: Medium
leetcode: https://leetcode.com/problems/longest-arithmetic-subsequence-of-given-difference/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, lis, hash-map]
subsection: "Dynamic Programming - Longest Increasing Subsequence"
---

# LeetCode 1218 — Longest Arithmetic Subsequence of Given Difference

**LeetCode:** [Longest Arithmetic Subsequence of Given Difference](https://leetcode.com/problems/longest-arithmetic-subsequence-of-given-difference/)

## Problem

Given an integer array `arr` and an integer `difference`, return the length of the longest subsequence in `arr` which is an arithmetic sequence such that the difference between adjacent elements in the subsequence equals `difference`.

**Example:**
```text
Input:  arr = {1, 5, 7, 8, 5, 3, 4, 2, 1}, difference = -2
Output: 4
Explanation: The longest arithmetic subsequence with step -2 is {7, 5, 3, 1} (length 4).
```

---

## Optimal Approach: Value-Indexed Hash Map LIS DP ($O(n)$)

### 1. Core Intuition

Because the step size `difference` is **fixed**, any arithmetic subsequence ending with value `x` **must** have `x - difference` as its immediately preceding value! Instead of scanning all `j < i` in $O(n^2)$, look up `dp[x - difference]` in $O(1)$ using a hash map `dp[val]` = longest valid subsequence ending with value `val`:
$$\text{dp}[x] = 1 + \text{dp}[x - \text{difference}]$$

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

class Solution {
public:
    int longestSubsequence(vector<int>& arr, int difference) {
        unordered_map<int, int> dp;
        dp.reserve(arr.size());

        int maxLen = 1;
        for (int x : arr) {
            auto it = dp.find(x - difference);
            int prevLen = (it == dp.end()) ? 0 : it->second;
            int curLen = prevLen + 1;
            dp[x] = curLen;
            maxLen = max(maxLen, curLen);
        }

        return maxLen;
    }
};
```

### 3. Detailed Dry Run

**Input:** `arr = {1, 5, 7, 8, 5, 3, 4, 2, 1}`, `difference = -2`

- `x = 1`: `dp[3]` missing $\rightarrow$ `dp[1] = 1`.
- `x = 5`: `dp[7]` missing $\rightarrow$ `dp[5] = 1`.
- `x = 7`: `dp[9]` missing $\rightarrow$ `dp[7] = 1`.
- `x = 8`: `dp[10]` missing $\rightarrow$ `dp[8] = 1`.
- `x = 5`: `dp[7] = 1` $\rightarrow$ `dp[5] = 2`.
- `x = 3`: `dp[5] = 2` $\rightarrow$ `dp[3] = 3`.
- `x = 4`: `dp[6]` missing $\rightarrow$ `dp[4] = 1`.
- `x = 2`: `dp[4] = 1` $\rightarrow$ `dp[2] = 2`.
- `x = 1`: `dp[3] = 3` $\rightarrow$ `dp[1] = 4` (`maxLen = 4`).

**Final Output:** `4`

### 4. Why This Works

If `x` appears multiple times in `arr`, later occurrences can extend at least every subsequence earlier occurrences could (plus any new ones formed in between), so overwriting `dp[x] = prevLen + 1` is always optimal.

### 5. Important Edge Cases & Follow-Ups

- **`difference == 0` (`arr = {4, 4, 4}`):** `x - difference == x`, so `dp[4]` increments `1 -> 2 -> 3`, accurately counting duplicates.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass with $O(1)$ average hash-map lookup and insertion. |
| **Space** | $O(n)$ | Hash map stores at most `n` distinct element values. |

> **Interview Pattern:** Fixed-Step HashMap LIS (`dp[x] = 1 + dp[x - diff]`). Compresses $O(n^2)$ index-scan DP to $O(n)$ whenever the predecessor value is uniquely determined.
