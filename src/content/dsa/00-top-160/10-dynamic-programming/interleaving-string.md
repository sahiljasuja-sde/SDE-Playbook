---
title: Interleaving String
order: 120
subsection: "Dynamic Programming"
difficulty: Medium
leetcode: https://leetcode.com/problems/interleaving-string/
tags: [dsa, cpp, faang-160, dynamic-programming, string]
---

# LeetCode 97 — Interleaving String

**LeetCode:** [Interleaving String](https://leetcode.com/problems/interleaving-string/)

## Problem

Given strings `s1`, `s2`, and `s3`, find whether `s3` is formed by an **interleaving** of `s1` and `s2` (preserving the relative left-to-right order of characters within both `s1` and `s2`).

**Example:**
```text
Input:  s1 = "aabcc", s2 = "dbbca", s3 = "aadbbcbcac"
Output: true
Explanation: s3 interleaves segments "aa" (s1), "dbbc" (s2), "bc" (s1), "a" (s2), "c" (s1).
```

---

## Optimal Approach: Rolling 1D Grid Reachability DP ($O(\min(M, N))$ Space)

### 1. Core Intuition

First check `s1.size() + s2.size() == s3.size()`. Any valid prefix of `s3` of length `i + j` must be formed by interleaving `s1[0..i-1]` and `s2[0..j-1]`, where its last character `s3[i + j - 1]` came from either `s1[i - 1]` or `s2[j - 1]`:
$$\text{dp}[i][j] = \big(\text{dp}[i - 1][j] \land s_1[i - 1] == s_3[i + j - 1]\big) \;\lor\; \big(\text{dp}[i][j - 1] \land s_2[j - 1] == s_3[i + j - 1]\big)$$
Swap `s1` and `s2` so `s2` is shorter, and collapse the 2D boolean table into a 1D vector `dp` of size `s2.size() + 1`.

### 2. Optimal C++ Solution

```cpp
#include <string>
#include <utility>
#include <vector>
using namespace std;

class Solution {
public:
    bool isInterleave(string s1, string s2, string s3) {
        if (s1.size() + s2.size() != s3.size()) {
            return false;
        }
        if (s1.size() < s2.size()) {
            swap(s1, s2); // Ensure s2 is shorter for O(min(M, N)) space
        }

        int m = static_cast<int>(s1.size());
        int n = static_cast<int>(s2.size());
        vector<bool> dp(n + 1, false);
        dp[0] = true;

        // Row 0: s3[0..j-1] formed exclusively by s2[0..j-1]
        for (int j = 1; j <= n; ++j) {
            dp[j] = dp[j - 1] && (s2[j - 1] == s3[j - 1]);
        }

        for (int i = 1; i <= m; ++i) {
            dp[0] = dp[0] && (s1[i - 1] == s3[i - 1]);
            for (int j = 1; j <= n; ++j) {
                char targetChar = s3[i + j - 1];
                dp[j] = (dp[j] && s1[i - 1] == targetChar) ||
                        (dp[j - 1] && s2[j - 1] == targetChar);
            }
        }

        return dp[n];
    }
};
```

### 3. Detailed Dry Run

**Input:** `s1 = "ab"`, `s2 = "bc"`, `s3 = "babc"` (`m = 2, n = 2`)

- Row 0 (`s1 = ""`): `dp = {T, T ('b'=='b'), F ('c'!='a')}`.
- Row 1 (`s1 = "a"`):
  - `j = 0`: `dp[0] = T && ('a' == 'b') = F`.
  - `j = 1`: `(dp[1] (T) && 'a'=='a') || (dp[0] (F) && 'b'=='a')` $\rightarrow$ `T` (`dp = {F, T, F}`).
  - `j = 2`: `(dp[2] (F) && 'a'=='b') || (dp[1] (T) && 'c'=='b')` $\rightarrow$ `F`.
- Row 2 (`s1 = "ab"`):
  - `j = 0`: `F`.
  - `j = 1`: `(dp[1] (T) && 'b'=='b') || ...` $\rightarrow$ `T`.
  - `j = 2`: `(dp[2] (F) && 'b'=='c') || (dp[1] (T) && 'c'=='c')` $\rightarrow$ `T`!
- Returns `dp[2] = true`.

**Final Output:** `true`

### 4. Why This Works

In the 1D inner loop, `dp[j]` before assignment holds `dp[i - 1][j]` (taking from `s1`) and `dp[j - 1]` already holds `dp[i][j - 1]` (taking from `s2`), so a single boolean expression updates `dp[j]` in-place without needing `prevDiag`.

### 5. Important Edge Cases & Follow-Ups

- **Empty strings (`s1 = "", s2 = "", s3 = ""`):** `0 + 0 == 0`, returns `dp[0] = true`.
- **Length mismatch (`s1 = "a", s2 = "b", s3 = "a"`):** Rejected immediately in $O(1)$ upfront.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(M \cdot N)$ | Evaluates all $(M + 1) \times (N + 1)$ prefix interleaving states. |
| **Space** | $O(\min(M, N))$ | Single 1D boolean array sized to the shorter input string. |

> **Interview Pattern:** 2D Grid Path Reachability compressed to 1D (`dp[j] = (dp[j] && match1) || (dp[j - 1] && match2)`).
