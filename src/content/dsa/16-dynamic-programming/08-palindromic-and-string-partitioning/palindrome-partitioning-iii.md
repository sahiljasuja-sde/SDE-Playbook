---
title: Palindrome Partitioning III
order: 1071
difficulty: Hard
leetcode: https://leetcode.com/problems/palindrome-partitioning-iii/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, palindrome, interval-dp, string]
subsection: "Dynamic Programming - Palindromic and String Partitioning"
---

# LeetCode 1278 — Palindrome Partitioning III

**LeetCode:** [Palindrome Partitioning III](https://leetcode.com/problems/palindrome-partitioning-iii/)

## Problem

You are given a string `s` containing lowercase letters and an integer `k`. You need to:
- First, change some characters of `s` to other lowercase English letters.
- Then divide `s` into `k` non-empty disjoint substrings such that each substring is a palindrome.

Return *the minimal number of characters that you need to change to divide the string*.

**Example:**
```text
Input:  s = "abc", k = 2
Output: 1
Explanation: Split into "ab" and "c" -> change 1 character in "ab" (e.g., "aa") to get 2 palindromes.
```

---

## Optimal Approach: Mismatch-Cost Interval Table + $k$-Segment Prefix DP ($O(k \cdot n^2)$)

### 1. Core Intuition

Decouple **substring conversion cost** from **optimal $k$-way partitioning**:
1. **Stage 1 — Substring Palindrome Repair Cost (`cost[l][r]` in $O(n^2)$):** The minimum character changes to turn `s[l .. r]` into a palindrome equals the number of mismatched mirror pairs:
   $$\text{cost}[l][r] = \mathbb{I}(s[l] \ne s[r]) + (l + 1 \le r - 1 \;?\; \text{cost}[l + 1][r - 1] : 0)$$
2. **Stage 2 — $k$-Group Partition DP (`dp[p][i]`):** Minimum changes to partition prefix `s[0 .. i]` into `p` non-empty palindromes (`1 <= p <= k`):
   - `dp[1][i] = cost[0][i]`.
   - For `p >= 2` and `i >= p - 1`, try every valid previous split endpoint `j` (`p - 2 <= j < i`):
     $$\text{dp}[p][i] = \min_{p - 2 \le j < i} \big(\text{dp}[p - 1][j] + \text{cost}[j + 1][i]\big)$$

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

class Solution {
public:
    int palindromePartition(string s, int k) {
        int n = static_cast<int>(s.size());

        // 1. Precompute min replacements to make s[l..r] a palindrome
        vector<vector<int>> cost(n, vector<int>(n, 0));
        for (int l = n - 1; l >= 0; --l) {
            for (int r = l + 1; r < n; ++r) {
                cost[l][r] = (s[l] != s[r] ? 1 : 0) + cost[l + 1][r - 1];
            }
        }

        // 2. dp[p][i] = min replacements to partition s[0..i] into p palindromes
        const int INF = 1e9;
        vector<vector<int>> dp(k + 1, vector<int>(n, INF));
        for (int i = 0; i < n; ++i) {
            dp[1][i] = cost[0][i];
        }

        for (int p = 2; p <= k; ++p) {
            for (int i = p - 1; i < n; ++i) {
                for (int j = p - 2; j < i; ++j) {
                    dp[p][i] = min(dp[p][i], dp[p - 1][j] + cost[j + 1][i]);
                }
            }
        }

        return dp[k][n - 1];
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "aabbc"`, `k = 3` (`n = 5`)

- `cost` highlights: `cost[0][1] = 0 ("aa")`, `cost[2][3] = 0 ("bb")`, `cost[4][4] = 0 ("c")`.
- `p = 1`: `dp[1] = {0, 0, 1, 2, 2}`.
- `p = 2`: `dp[2][3] = dp[1][1] + cost[2][3] = 0 + 0 = 0`.
- `p = 3`: `dp[3][4] = dp[2][3] + cost[4][4] = 0 + 0 = 0`.

**Final Output:** `0`

### 4. Why This Works

Notice that when `l + 1 > r - 1` (i.e., `r == l + 1`), `cost[l + 1][r - 1]` reads the lower-triangle default `0`, making `cost[l][r] = (s[l] != s[r]) + cost[l + 1][r - 1]` clean without extra bounds checks.

### 5. Important Edge Cases & Follow-Ups

- **`k == n` (`s = "abcdef", k = 6`):** Every character becomes its own length-1 palindrome (`cost[i][i] = 0`), returning `0`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(k \cdot n^2)$ | $O(n^2)$ cost table construction plus $O(k \cdot n^2)$ partition transitions ($n \le 100$). |
| **Space** | $O(n^2)$ | Stores `cost` (`n x n`) and `dp` (`(k + 1) x n`). |

> **Interview Pattern:** Interval Cost Precomputation + Exact-$k$ Prefix Partitioning (`dp[p][i] = min_{j < i} (dp[p - 1][j] + cost[j + 1][i])`).
