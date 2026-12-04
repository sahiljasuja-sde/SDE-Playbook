---
title: Longest Common Subsequence
order: 16
difficulty: Medium
leetcode: https://leetcode.com/problems/longest-common-subsequence/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, lcs, string]
subsection: "Dynamic Programming - Two Sequences and Longest Common Subsequence"
---

# LeetCode 1143 — Longest Common Subsequence

**LeetCode:** [Longest Common Subsequence](https://leetcode.com/problems/longest-common-subsequence/)

## Problem

Given two strings `text1` and `text2`, return *the length of their longest **common subsequence***. If there is no **common subsequence**, return `0`. A **subsequence** of a string is a new string generated from the original string with some characters (can be none) deleted without changing the relative order of the remaining characters.

**Example:**
```text
Input:  text1 = "abcde", text2 = "ace"
Output: 3
Explanation: The longest common subsequence is "ace" (length 3).
```

---

## Optimal Approach: Single-Row Rolling Prefix LCS DP ($O(\min(M, N))$ Space)

### 1. Core Intuition

Compare prefixes `text1[0 .. i - 1]` and `text2[0 .. j - 1]`:
- **Characters match (`text1[i - 1] == text2[j - 1]`):** Extend the LCS of both shorter prefixes by `1`:
  $$\text{dp}[i][j] = 1 + \text{dp}[i - 1][j - 1]$$
- **Characters differ (`text1[i - 1] != text2[j - 1]`):** Discard one trailing character from either string and take the better result:
  $$\text{dp}[i][j] = \max(\text{dp}[i - 1][j],\; \text{dp}[i][j - 1])$$

Ensure `text2` is the shorter string (`swap(text1, text2)` if `text1.size() < text2.size()`) and compress the 2D table to a single 1D row `dp(n + 1, 0)` by saving `prevDiag` (`dp[i - 1][j - 1]`) before overwriting `dp[j]`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <string>
#include <utility>
#include <vector>
using namespace std;

class Solution {
public:
    int longestCommonSubsequence(string text1, string text2) {
        if (text1.size() < text2.size()) {
            swap(text1, text2);
        }

        int m = static_cast<int>(text1.size());
        int n = static_cast<int>(text2.size());
        vector<int> dp(n + 1, 0);

        for (int i = 1; i <= m; ++i) {
            int prevDiag = 0; // dp[i - 1][0]
            for (int j = 1; j <= n; ++j) {
                int savedTop = dp[j];
                if (text1[i - 1] == text2[j - 1]) {
                    dp[j] = 1 + prevDiag;
                } else {
                    dp[j] = max(dp[j], dp[j - 1]);
                }
                prevDiag = savedTop;
            }
        }

        return dp[n];
    }
};
```

### 3. Detailed Dry Run

**Input:** `text1 = "abcde"`, `text2 = "ace"` (`m = 5, n = 3`)

- Init: `dp = {0, 0, 0, 0}`.
- `i = 1 ('a')`: `'a' == 'a'` at `j = 1` $\rightarrow$ `dp = {0, 1, 1, 1}`.
- `i = 2 ('b')`: no matches $\rightarrow$ `dp = {0, 1, 1, 1}`.
- `i = 3 ('c')`: `'c' == 'c'` at `j = 2` (`prevDiag = 1`) $\rightarrow$ `dp = {0, 1, 2, 2}`.
- `i = 4 ('d')`: no matches $\rightarrow$ `dp = {0, 1, 2, 2}`.
- `i = 5 ('e')`: `'e' == 'e'` at `j = 3` (`prevDiag = 2`) $\rightarrow$ `dp = {0, 1, 2, 3}`.

**Final Output:** `3`

### 4. Why This Works

Swapping the shorter string into the inner loop bounds auxiliary memory strictly by $\min(M, N)$ while `savedTop -> prevDiag` preserves the diagonal predecessor `dp[i - 1][j - 1]` across in-place row updates.

### 5. Important Edge Cases & Follow-Ups

- **Disjoint alphabets (`text1 = "abc", text2 = "def"`):** No character ever matches, returning `0`.
- **Follow-up — Print the actual LCS string:** Retain the full `(m + 1) x (n + 1)` DP table and backtrack from `(m, n)` (stepping diagonally when `text1[i - 1] == text2[j - 1]`, or toward the larger of `dp[i - 1][j]` and `dp[i][j - 1]`).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(M \cdot N)$ | Compares all $M \cdot N$ character pairs in $O(1)$ time each. |
| **Space** | $O(\min(M, N))$ | Single 1D rolling row sized to the shorter input string. |

> **Interview Pattern:** Two-Prefix LCS Kernel (`match -> 1 + prevDiag`, `mismatch -> max(top, left)`). The foundational template for all two-sequence DP problems.
