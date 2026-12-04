---
title: Longest Common Subsequence
order: 117
subsection: "Dynamic Programming"
difficulty: Medium
leetcode: https://leetcode.com/problems/longest-common-subsequence/
tags: [dsa, cpp, faang-160, dynamic-programming, string]
---

# LeetCode 1143 — Longest Common Subsequence

**LeetCode:** [Longest Common Subsequence](https://leetcode.com/problems/longest-common-subsequence/)

## Problem

Given two strings `text1` and `text2`, return the **length of their longest common subsequence** (or `0` if there is no common subsequence). A subsequence is formed by deleting some (or no) characters without changing the relative order of the remaining characters.

**Example:**
```text
Input:  text1 = "abcde", text2 = "ace"
Output: 3
Explanation: The longest common subsequence is "ace", which has length 3.
```

---

## Optimal Approach: Space-Compressed 1D Rolling Row DP ($O(\min(M, N))$ Space)

### 1. Core Intuition

In the standard 2D LCS recurrence comparing prefixes `text1[0..i-1]` and `text2[0..j-1]`:
- If `text1[i - 1] == text2[j - 1]`: $\text{dp}[i][j] = 1 + \text{dp}[i - 1][j - 1]$ (diagonal match).
- Else: $\text{dp}[i][j] = \max(\text{dp}[i - 1][j],\; \text{dp}[i][j - 1])$ (max of top or left).

Since row `i` depends only on row `i - 1`, compress the $M \times N$ matrix into a single 1D array `dp` sized to the **shorter** string (`n = min(text1.size(), text2.size())`) while caching `prevDiag` (`dp[i - 1][j - 1]`) before overwriting `dp[j]`.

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
            swap(text1, text2); // Ensure text2 is the shorter string
        }

        int m = static_cast<int>(text1.size());
        int n = static_cast<int>(text2.size());
        vector<int> dp(n + 1, 0);

        for (int i = 1; i <= m; ++i) {
            int prevDiag = 0; // dp[i - 1][0]
            for (int j = 1; j <= n; ++j) {
                int temp = dp[j]; // Save dp[i - 1][j] before overwriting
                if (text1[i - 1] == text2[j - 1]) {
                    dp[j] = 1 + prevDiag;
                } else {
                    dp[j] = max(dp[j], dp[j - 1]);
                }
                prevDiag = temp;
            }
        }

        return dp[n];
    }
};
```

### 3. Detailed Dry Run

**Input:** `text1 = "abcde"`, `text2 = "ace"` (`m = 5, n = 3`)

- Init: `dp = {0, 0, 0, 0}`.
- `i = 1 ('a')`: `j = 1 ('a')` matches $\rightarrow$ `dp = {0, 1, 1, 1}`.
- `i = 2 ('b')`: no matches $\rightarrow$ `dp = {0, 1, 1, 1}`.
- `i = 3 ('c')`: `j = 2 ('c')` matches (`prevDiag = 1`) $\rightarrow$ `dp = {0, 1, 2, 2}`.
- `i = 4 ('d')`: no matches $\rightarrow$ `dp = {0, 1, 2, 2}`.
- `i = 5 ('e')`: `j = 3 ('e')` matches (`prevDiag = 2`) $\rightarrow$ `dp = {0, 1, 2, 3}`.
- Returns `dp[3] = 3`.

**Final Output:** `3`

### 4. Why This Works

Capturing `int temp = dp[j]` prior to mutating `dp[j]` preserves the exact upper-left diagonal value `dp[i - 1][j - 1]` for column `j + 1`, cutting auxiliary space from $O(M \cdot N)$ down to $O(\min(M, N))$.

### 5. Important Edge Cases & Follow-Ups

- **No common characters (`text1 = "abc", text2 = "def"`):** Returns `0`.
- **Follow-up — Longest Palindromic Subsequence (LC 516):** Equivalent to `longestCommonSubsequence(s, reverse(s))`!
- **Follow-up — Reconstruct the actual LCS string:** Retain the full $(M + 1) \times (N + 1)$ DP table and backtrack from `(m, n)` to `(0, 0)`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(M \cdot N)$ | Compares every pair of characters across both strings once. |
| **Space** | $O(\min(M, N))$ | Single 1D DP row sized to the shorter input string. |

> **Interview Pattern:** 2-String Alignment DP + `prevDiag` 1D Rolling Compression. Foundation for Edit Distance (LC 72), Longest Palindromic Subsequence (LC 516), and Shortest Common Supersequence (LC 1092).
