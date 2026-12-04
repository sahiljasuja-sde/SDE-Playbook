---
title: Distinct Subsequences
order: 1061
difficulty: Hard
leetcode: https://leetcode.com/problems/distinct-subsequences/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, lcs, string]
subsection: "Dynamic Programming - Two Sequences and Longest Common Subsequence"
---

# LeetCode 115 — Distinct Subsequences

**LeetCode:** [Distinct Subsequences](https://leetcode.com/problems/distinct-subsequences/)

## Problem

Given two strings `s` and `t`, return *the number of distinct **subsequences** of `s` which equals `t`*. The test cases are generated so that the answer fits on a 32-bit signed integer.

**Example:**
```text
Input:  s = "rabbbit", t = "rabbit"
Output: 3
Explanation: Choose any 2 of the 3 'b's in "rabbbit" to match "rabbit" in C(3, 2) = 3 ways.
```

---

## Optimal Approach: Reverse-Column Rolling 1D Subsequence-Count DP ($O(N)$ Space)

### 1. Core Intuition

Let `dp[i][j]` be the number of distinct subsequences of `s[0 .. i - 1]` equal to `t[0 .. j - 1]`:
- **Base case:** An empty target `t[0 .. -1]` matches any prefix of `s` in `1` way (`dp[i][0] = 1`).
- **Transition at `(i, j)`:**
  - You can always **skip `s[i - 1]`**, contributing `dp[i - 1][j]` ways.
  - If **`s[i - 1] == t[j - 1]`**, you can also **match `s[i - 1]` with `t[j - 1]`**, adding `dp[i - 1][j - 1]` ways:
    $$\text{dp}[i][j] = \text{dp}[i - 1][j] + \mathbb{I}(s[i - 1] == t[j - 1]) \cdot \text{dp}[i - 1][j - 1]$$
- Sweeping **`j` backward from `n` down to `1`** in a 1D array `dp(n + 1, 0)` (with `dp[0] = 1`) reads `dp[j - 1]` from row `i - 1` before it is modified!

### 2. Optimal C++ Solution

```cpp
#include <cstdint>
#include <string>
#include <vector>
using namespace std;

class Solution {
public:
    int numDistinct(string s, string t) {
        int m = static_cast<int>(s.size());
        int n = static_cast<int>(t.size());
        if (m < n) {
            return 0;
        }

        // uint64_t provides well-defined modulo-2^64 arithmetic if intermediate unreachable prefixes grow large
        vector<uint64_t> dp(n + 1, 0);
        dp[0] = 1;

        for (int i = 1; i <= m; ++i) {
            for (int j = min(i, n); j >= 1; --j) {
                if (s[i - 1] == t[j - 1]) {
                    dp[j] += dp[j - 1];
                }
            }
        }

        return static_cast<int>(dp[n]);
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "babgbag"`, `t = "bag"` (`m = 7, n = 3`)

- Init: `dp = {1, 0, 0, 0}` (indices `0:'""', 1:'b', 2:'ba', 3:'bag'`).
- `i = 1 ('b')`: `j = 1` matches $\rightarrow$ `dp = {1, 1, 0, 0}`.
- `i = 2 ('a')`: `j = 2` matches $\rightarrow$ `dp = {1, 1, 1, 0}`.
- `i = 3 ('b')`: `j = 1` matches $\rightarrow$ `dp = {1, 2, 1, 0}`.
- `i = 4 ('g')`: `j = 3` matches $\rightarrow$ `dp = {1, 2, 1, 1}`.
- `i = 5 ('b')`: `j = 1` matches $\rightarrow$ `dp = {1, 3, 1, 1}`.
- `i = 6 ('a')`: `j = 2` matches (`1 + 3 = 4`) $\rightarrow$ `dp = {1, 3, 4, 1}`.
- `i = 7 ('g')`: `j = 3` matches (`1 + 4 = 5`) $\rightarrow$ `dp = {1, 3, 4, 5}`.

**Final Output:** `5`

### 4. Why This Works

Notice how sweeping `j` right-to-left (`min(i, n) -> 1`) turns `dp[i][j] = dp[i - 1][j] + dp[i - 1][j - 1]` into an in-place 0/1-Knapsack-style addition `dp[j] += dp[j - 1]` with zero temporary variables.

### 5. Important Edge Cases & Follow-Ups

- **`s.size() < t.size()`:** Early check returns `0` immediately.
- **Intermediate overflow safety:** Using `uint64_t` ensures well-defined wraparound arithmetic in C++ even if an intermediate `dp[j]` temporarily exceeds 64 bits before the final `dp[n]` result (which is guaranteed `< 2^31`).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(M \cdot N)$ | Evaluates up to `min(i, N)` positions for each character in `s`. |
| **Space** | $O(N)$ | Single 1D array of size `N + 1`. |

> **Interview Pattern:** Match-or-Skip Subsequence Counting (`for j = min(i, n) down to 1: if (s[i - 1] == t[j - 1]) dp[j] += dp[j - 1];`).
