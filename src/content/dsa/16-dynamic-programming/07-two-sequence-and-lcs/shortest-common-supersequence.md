---
title: Shortest Common Supersequence
order: 1062
difficulty: Hard
leetcode: https://leetcode.com/problems/shortest-common-supersequence/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, lcs, string]
subsection: "Dynamic Programming - Two Sequences and Longest Common Subsequence"
---

# LeetCode 1092 — Shortest Common Supersequence

**LeetCode:** [Shortest Common Supersequence](https://leetcode.com/problems/shortest-common-supersequence/)

## Problem

Given two strings `str1` and `str2`, return *the shortest string that has both `str1` and `str2` as **subsequences***. If there are multiple valid strings, return **any** of them.

**Example:**
```text
Input:  str1 = "abac", str2 = "cab"
Output: "cabac"
Explanation: Length = 4 + 3 - LCS("abac", "cab") = 7 - 2 = 5 ("cabac" contains both "abac" and "cab").
```

---

## Optimal Approach: 2D LCS Table + Reverse Alignment Path Backtracking ($O(M \cdot N)$)

### 1. Core Intuition

Any supersequence of length $M + N - \text{LCS}$ shares the LCS characters **once** and interleaves the remaining non-LCS characters of `str1` and `str2` in relative order:
1. Build the full `(m + 1) x (n + 1)` LCS DP table `dp[i][j]`.
2. Backtrack from `(i = m, j = n)` while `i > 0 && j > 0`:
   - **Match (`str1[i - 1] == str2[j - 1]`):** Emit `str1[i - 1]` **once** and step diagonally (`--i; --j;`).
   - **Step up (`dp[i - 1][j] >= dp[i][j - 1]`):** Emit `str1[i - 1]` and move `--i`.
   - **Step left (`dp[i][j - 1] > dp[i - 1][j]`):** Emit `str2[j - 1]` and move `--j`.
3. Drain any leftover prefix characters (`while (i > 0)` / `while (j > 0)`) and `reverse` the accumulated string.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

class Solution {
public:
    string shortestCommonSupersequence(string str1, string str2) {
        int m = static_cast<int>(str1.size());
        int n = static_cast<int>(str2.size());

        vector<vector<int>> dp(m + 1, vector<int>(n + 1, 0));
        for (int i = 1; i <= m; ++i) {
            for (int j = 1; j <= n; ++j) {
                if (str1[i - 1] == str2[j - 1]) {
                    dp[i][j] = 1 + dp[i - 1][j - 1];
                } else {
                    dp[i][j] = max(dp[i - 1][j], dp[i][j - 1]);
                }
            }
        }

        string scs;
        scs.reserve(m + n - dp[m][n]);

        int i = m;
        int j = n;
        while (i > 0 && j > 0) {
            if (str1[i - 1] == str2[j - 1]) {
                scs.push_back(str1[i - 1]);
                --i;
                --j;
            } else if (dp[i - 1][j] >= dp[i][j - 1]) {
                scs.push_back(str1[i - 1]);
                --i;
            } else {
                scs.push_back(str2[j - 1]);
                --j;
            }
        }

        while (i > 0) {
            scs.push_back(str1[--i]);
        }
        while (j > 0) {
            scs.push_back(str2[--j]);
        }

        reverse(scs.begin(), scs.end());
        return scs;
    }
};
```

### 3. Detailed Dry Run

**Input:** `str1 = "abac"`, `str2 = "cab"`

- LCS length `dp[4][3] = 2` (`"ab"`).
- Backtrack from `(i = 4, j = 3)`:
  - `'c' != 'b'`, `dp[3][3] (2) >= dp[4][2] (2)` $\rightarrow$ push `'c'`, `i = 3`.
  - `'a' != 'b'`, `dp[2][3] (2) >= dp[3][2] (2)` $\rightarrow$ push `'a'`, `i = 2`.
  - `'b' == 'b'` $\rightarrow$ push `'b'`, `i = 1, j = 2`.
  - `'a' == 'a'` $\rightarrow$ push `'a'`, `i = 0, j = 1`.
  - Drain remaining `str2`: push `'c'`, `j = 0`.
- Reverse `"cabac"` $\rightarrow$ `"cabac"`.

**Final Output:** `"cabac"`

### 4. Why This Works

Retaining the 2D `dp` table preserves the exact optimal subproblem choices so backtracking emits every LCS character once and every non-LCS character from its respective string in valid topological order.

### 5. Important Edge Cases & Follow-Ups

- **One string is already a subsequence of the other (`str1 = "abcdef", str2 = "ace"`):** Returns `"abcdef"` of length `6 + 3 - 3 = 6`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(M \cdot N)$ | $O(M \cdot N)$ table construction plus $O(M + N)$ reverse path reconstruction. |
| **Space** | $O(M \cdot N)$ | Full 2D LCS table required to reconstruct the supersequence string. |

> **Interview Pattern:** LCS Table + Backtrack Reconstruction (`length = M + N - LCS`; emit matched char once on diagonal step, emit skipped char on up/left step).
