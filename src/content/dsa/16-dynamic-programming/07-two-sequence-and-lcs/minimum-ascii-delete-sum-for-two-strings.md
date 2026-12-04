---
title: Minimum ASCII Delete Sum for Two Strings
order: 1059
difficulty: Medium
leetcode: https://leetcode.com/problems/minimum-ascii-delete-sum-for-two-strings/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, lcs, string]
subsection: "Dynamic Programming - Two Sequences and Longest Common Subsequence"
---

# LeetCode 712 — Minimum ASCII Delete Sum for Two Strings

**LeetCode:** [Minimum ASCII Delete Sum for Two Strings](https://leetcode.com/problems/minimum-ascii-delete-sum-for-two-strings/)

## Problem

Given two strings `s1` and `s2`, return *the lowest **ASCII** sum of deleted characters to make two strings equal*.

**Example:**
```text
Input:  s1 = "sea", s2 = "eat"
Output: 231
Explanation: Delete 's' (115) from "sea" and 't' (116) from "eat" -> both become "ea", total cost = 115 + 116 = 231.
```

---

## Optimal Approach: ASCII-Weighted LCS Alignment DP ($O(N)$ Space)

### 1. Core Intuition

Instead of maximizing the *length* of the common subsequence, maximize the **ASCII sum of the retained common subsequence** (`maxCommonAscii`), and subtract twice that sum from the combined ASCII sum of both strings:
$$\text{minDeleteSum} = \text{totalAscii}(s_1) + \text{totalAscii}(s_2) - 2 \cdot \text{maxCommonAscii}(s_1, s_2)$$
- When `s1[i - 1] == s2[j - 1]`, keeping that matching character saves `2 * static_cast<int>(s1[i - 1])` in deletion cost, so `dp[j] = prevDiag + static_cast<int>(s1[i - 1])`.
- Otherwise, `dp[j] = max(dp[j], dp[j - 1])`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <numeric>
#include <string>
#include <utility>
#include <vector>
using namespace std;

class Solution {
public:
    int minimumDeleteSum(string s1, string s2) {
        int totalAscii = accumulate(s1.begin(), s1.end(), 0) +
                         accumulate(s2.begin(), s2.end(), 0);

        if (s1.size() < s2.size()) {
            swap(s1, s2);
        }

        int m = static_cast<int>(s1.size());
        int n = static_cast<int>(s2.size());
        vector<int> dp(n + 1, 0);

        for (int i = 1; i <= m; ++i) {
            int prevDiag = 0;
            for (int j = 1; j <= n; ++j) {
                int savedTop = dp[j];
                if (s1[i - 1] == s2[j - 1]) {
                    dp[j] = prevDiag + static_cast<int>(s1[i - 1]);
                } else {
                    dp[j] = max(dp[j], dp[j - 1]);
                }
                prevDiag = savedTop;
            }
        }

        return totalAscii - 2 * dp[n];
    }
};
```

### 3. Detailed Dry Run

**Input:** `s1 = "sea"`, `s2 = "eat"` (`'s'=115, 'e'=101, 'a'=97, 't'=116`)

- `totalAscii = (115 + 101 + 97) + (101 + 97 + 116) = 313 + 314 = 627`.
- Max ASCII common subsequence is `"ea"` with sum `101 + 97 = 198` (`dp[3] = 198`).
- `627 - 2 * 198 = 627 - 396 = 231`.

**Final Output:** `231`

### 4. Why This Works

Every character not included in the shared common subsequence must be deleted from its respective string, so minimizing deleted ASCII sum is mathematically dual to maximizing retained common subsequence ASCII sum.

### 5. Important Edge Cases & Follow-Ups

- **Identical strings (`s1 = "abc", s2 = "abc"`):** `dp[n] = totalAscii / 2`, returning `0`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(M \cdot N)$ | Standard LCS table traversal over $M \cdot N$ pairs. |
| **Space** | $O(\min(M, N))$ | Single rolling 1D array sized to the shorter string. |

> **Interview Pattern:** Weighted LCS Duality (`minDeleteWeight = sum(A) + sum(B) - 2 * maxCommonWeight(A, B)`).
