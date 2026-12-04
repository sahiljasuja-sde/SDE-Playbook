---
title: Longest Palindromic Subsequence
order: 1066
difficulty: Medium
leetcode: https://leetcode.com/problems/longest-palindromic-subsequence/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, palindrome, interval-dp, string]
subsection: "Dynamic Programming - Palindromic and String Partitioning"
---

# LeetCode 516 — Longest Palindromic Subsequence

**LeetCode:** [Longest Palindromic Subsequence](https://leetcode.com/problems/longest-palindromic-subsequence/)

## Problem

Given a string `s`, find *the longest palindromic **subsequence**'s length in `s`*. A **subsequence** is a sequence that can be derived from another sequence by deleting some or no elements without changing the order of the remaining elements.

**Example:**
```text
Input:  s = "bbbab"
Output: 4
Explanation: One possible longest palindromic subsequence is "bbbb" (length 4).
```

---

## Optimal Approach: Reverse-Start Rolling 1D Interval DP ($O(n)$ Space)

### 1. Core Intuition

Let `dp[i][j]` be the length of the longest palindromic subsequence inside substring `s[i .. j]` (`0 <= i <= j < n`):
- **Base case:** Every single character is a palindrome of length `1` (`dp[i][i] = 1`).
- **Endpoints match (`s[i] == s[j]`):** Both characters wrap the optimal inner subsequence `s[i + 1 .. j - 1]`:
  $$\text{dp}[i][j] = 2 + \text{dp}[i + 1][j - 1]$$
- **Endpoints differ (`s[i] != s[j]`):** Drop either `s[i]` or `s[j]` and take the better sub-interval:
  $$\text{dp}[i][j] = \max(\text{dp}[i + 1][j],\; \text{dp}[i][j - 1])$$

Iterating `i` **backward** from `n - 2` down to `0` and `j` **forward** from `i + 1` to `n - 1` lets a single 1D array `dp(n, 1)` hold row `i + 1` while `prevDiag` preserves `dp[i + 1][j - 1]`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

class Solution {
public:
    int longestPalindromeSubseq(string s) {
        int n = static_cast<int>(s.size());
        vector<int> dp(n, 1);

        for (int i = n - 2; i >= 0; --i) {
            int prevDiag = 0; // dp[i + 1][i] for empty inner range
            for (int j = i + 1; j < n; ++j) {
                int savedBottom = dp[j]; // dp[i + 1][j]
                if (s[i] == s[j]) {
                    dp[j] = 2 + prevDiag;
                } else {
                    dp[j] = max(dp[j], dp[j - 1]);
                }
                prevDiag = savedBottom;
            }
        }

        return dp[n - 1];
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "bbbab"` (`n = 5`)

- Init: `dp = {1, 1, 1, 1, 1}`.
- `i = 3 ('a')`: `j = 4 ('b')` $\rightarrow$ `dp = {1, 1, 1, 1, 1}`.
- `i = 2 ('b')`: `j = 3 -> 1`, `j = 4 ('b' == 'b', prevDiag = 1) -> 3` $\rightarrow$ `dp = {1, 1, 1, 1, 3}`.
- `i = 1 ('b')`: `j = 2 -> 2`, `j = 3 -> 2`, `j = 4 -> 3` $\rightarrow$ `dp = {1, 1, 2, 2, 3}`.
- `i = 0 ('b')`: `j = 1 -> 2`, `j = 2 -> 3`, `j = 3 -> 3`, `j = 4 ('b' == 'b', prevDiag = 2) -> 4` $\rightarrow$ `dp = {1, 2, 3, 3, 4}`.
- Returns `dp[4] = 4`.

**Final Output:** `4`

### 4. Why This Works

Evaluating `i` from `n - 2` down to `0` ensures row `i + 1` is already finalized before row `i` reads `dp[j]` (`dp[i + 1][j]`) and `prevDiag` (`dp[i + 1][j - 1]`).

### 5. Important Edge Cases & Follow-Ups

- **Single character (`s = "a"`):** `n - 2 = -1` skips outer loop and returns `dp[0] = 1`.
- **Two-sequence equivalence:** $\text{LPS}(s) \equiv \text{LCS}(s, \text{reverse}(s))$.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n^2)$ | Evaluates all $\binom{n}{2}$ pairs `(i, j)` with `i < j`. |
| **Space** | $O(n)$ | Single 1D rolling interval array of size `n`. |

> **Interview Pattern:** Palindromic Interval Compression (`i` down from `n - 2`, `j` up from `i + 1`; match $\implies 2 + \text{prevDiag}$, mismatch $\implies \max(\text{dp}[j], \text{dp}[j - 1])$).
