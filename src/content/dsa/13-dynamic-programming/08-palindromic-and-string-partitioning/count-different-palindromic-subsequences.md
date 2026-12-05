---
title: Count Different Palindromic Subsequences
order: 1073
difficulty: Hard
leetcode: https://leetcode.com/problems/count-different-palindromic-subsequences/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, palindrome, interval-dp, string]
subsection: "Dynamic Programming - Palindromic and String Partitioning"
---

# LeetCode 730 — Count Different Palindromic Subsequences

**LeetCode:** [Count Different Palindromic Subsequences](https://leetcode.com/problems/count-different-palindromic-subsequences/)

## Problem

Given a string `s`, return *the number of different non-empty palindromic subsequences in `s`*. Since the answer may be very large, return it **modulo $10^9 + 7$**. A subsequence of a string is obtained by deleting zero or more characters from the string. A sequence is palindromic if it is equal to the sequence reversed. Two sequences `a_1, a_2, ...` and `b_1, b_2, ...` are different if there is some `i` for which `a_i != b_i`.

**Example:**
```text
Input:  s = "bccb"
Output: 6
Explanation: The 6 distinct non-empty palindromic subsequences are "b", "c", "bb", "cc", "bcb", "bccb".
```

---

## Optimal Approach: Boundary-Match Inclusion-Exclusion Interval DP ($O(n^2)$)

### 1. Core Intuition

Unlike LC 516 (which finds maximum length), counting **distinct** palindromic subsequences must never double-count identical strings generated from different indices. Let `dp[i][j]` be the number of distinct non-empty palindromic subsequences in `s[i .. j]`:
- **Base case:** `dp[i][i] = 1`.
- **Case 1 — Endpoints differ (`s[i] != s[j]`):** By inclusion-exclusion over `[i + 1, j]` and `[i, j - 1]`:
  $$\text{dp}[i][j] = \text{dp}[i + 1][j] + \text{dp}[i][j - 1] - \text{dp}[i + 1][j - 1]$$
- **Case 2 — Endpoints match (`s[i] == s[j] = c`):** Every distinct palindrome `P` in `s[i + 1 .. j - 1]` stays distinct *and* yields a wrapped palindrome `c + P + c` (`2 * dp[i + 1][j - 1]` candidates), adjusted by how many times `c` already appears inside `(i, j)` using precomputed `low = nextSame[i]` and `high = prevSame[j]`:
  1. **`low > high` (no `c` inside `(i, j)`):** Neither `"c"` nor `"cc"` existed inside `(i, j)` $\rightarrow$ add **`+ 2`**:
     $$\text{dp}[i][j] = 2 \cdot \text{dp}[i + 1][j - 1] + 2$$
  2. **`low == high` (exactly one `c` inside `(i, j)`):** `"c"` already existed inside `(i, j)`, only `"cc"` is new $\rightarrow$ add **`+ 1`**:
     $$\text{dp}[i][j] = 2 \cdot \text{dp}[i + 1][j - 1] + 1$$
  3. **`low < high` (two or more `c`s inside `(i, j)`):** Both `"c"` and `"cc"` already existed, AND every palindrome `Q` inside `(low, high)` was already wrapped as `c + Q + c` by the inner pair `(low, high)` $\rightarrow$ subtract **`dp[low + 1][high - 1]`**:
     $$\text{dp}[i][j] = 2 \cdot \text{dp}[i + 1][j - 1] - \text{dp}[\text{low} + 1][\text{high} - 1]$$

### 2. Optimal C++ Solution

```cpp
#include <array>
#include <cstdint>
#include <string>
#include <vector>
using namespace std;

class Solution {
public:
    int countPalindromicSubsequences(string s) {
        constexpr int64_t MOD = 1'000'000'007;
        int n = static_cast<int>(s.size());

        // Precompute next/previous index with the same character in O(n)
        vector<int> nextSame(n, n);
        vector<int> prevSame(n, -1);
        array<int, 4> lastPos{};

        lastPos.fill(-1);
        for (int i = 0; i < n; ++i) {
            int ch = s[i] - 'a';
            prevSame[i] = lastPos[ch];
            lastPos[ch] = i;
        }

        lastPos.fill(n);
        for (int i = n - 1; i >= 0; --i) {
            int ch = s[i] - 'a';
            nextSame[i] = lastPos[ch];
            lastPos[ch] = i;
        }

        vector<vector<int64_t>> dp(n, vector<int64_t>(n, 0));
        for (int i = 0; i < n; ++i) {
            dp[i][i] = 1;
        }

        for (int i = n - 2; i >= 0; --i) {
            for (int j = i + 1; j < n; ++j) {
                if (s[i] != s[j]) {
                    dp[i][j] = dp[i + 1][j] + dp[i][j - 1] - dp[i + 1][j - 1];
                } else {
                    int low = nextSame[i];
                    int high = prevSame[j];
                    if (low > high) {
                        dp[i][j] = 2 * dp[i + 1][j - 1] + 2;
                    } else if (low == high) {
                        dp[i][j] = 2 * dp[i + 1][j - 1] + 1;
                    } else {
                        dp[i][j] = 2 * dp[i + 1][j - 1] - dp[low + 1][high - 1];
                    }
                }
                dp[i][j] = ((dp[i][j] % MOD) + MOD) % MOD;
            }
        }

        return static_cast<int>(dp[0][n - 1]);
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "bccb"` (`n = 4`)

- Singletons: `dp[0][0] = dp[1][1] = dp[2][2] = dp[3][3] = 1`.
- Length 2:
  - `[1, 2] ("cc")`: `'c' == 'c'`, `low = 2 > high = 1` $\rightarrow$ `2 * 0 + 2 = 2` (`"c", "cc"`).
  - `[0, 1] ("bc")` and `[2, 3] ("cb")`: `1 + 1 - 0 = 2`.
- Length 3:
  - `[0, 2] ("bcc")`: `'b' != 'c'` $\rightarrow$ `dp[1][2] (2) + dp[0][1] (2) - dp[1][1] (1) = 3`.
  - `[1, 3] ("ccb")`: `'c' != 'b'` $\rightarrow$ `2 + 2 - 1 = 3`.
- Length 4 (`[0, 3] ("bccb")`):
  - `'b' == 'b'`, `low = nextSame[0] = 3 > high = prevSame[3] = 0` $\rightarrow$ `2 * dp[1][2] + 2 = 2 * 2 + 2 = 6`.

**Final Output:** `6`

### 4. Why This Works

Precomputing `nextSame` and `prevSame` reduces each interval transition from an $O(n)$ character scan to $O(1)$ lookup, while `((val % MOD) + MOD) % MOD` keeps modular subtraction strictly non-negative.

### 5. Important Edge Cases & Follow-Ups

- **All identical characters (`s = "aaaa"`):**
  - `dp[0][0] = 1`, `dp[0][1] = 2`, `dp[0][2] = 2*1 + 1 = 3`, `dp[0][3] = 2*2 - 0 = 4` (`"a", "aa", "aaa", "aaaa"`).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n^2)$ | $O(n)$ `nextSame`/`prevSame` preprocessing plus $O(1)$ per `(i, j)` interval. |
| **Space** | $O(n^2)$ | Stores the `n x n` `int64_t` interval table `dp`. |

> **Interview Pattern:** Distinct-Subsequence Interval Deduplication (`low = nextSame[i], high = prevSame[j]`: `low > high -> +2`, `low == high -> +1`, `low < high -> -dp[low + 1][high - 1]`).
