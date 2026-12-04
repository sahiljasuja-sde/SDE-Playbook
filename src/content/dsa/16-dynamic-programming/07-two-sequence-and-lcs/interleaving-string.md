---
title: Interleaving String
order: 1064
difficulty: Medium
leetcode: https://leetcode.com/problems/interleaving-string/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, lcs, string]
subsection: "Dynamic Programming - Two Sequences and Longest Common Subsequence"
---

# LeetCode 97 — Interleaving String

**LeetCode:** [Interleaving String](https://leetcode.com/problems/interleaving-string/)

## Problem

Given strings `s1`, `s2`, and `s3`, find whether `s3` is formed by an **interleaving** of `s1` and `s2`. An **interleaving** of two strings `s` and `t` is a configuration where `s` and `t` are divided into `n` and `m` substrings respectively, such that `|n - m| <= 1` and the substrings alternate (`s_1 + t_1 + s_2 + t_2 + ...` or `t_1 + s_1 + t_2 + s_2 + ...`).

**Example:**
```text
Input:  s1 = "aabcc", s2 = "dbbca", s3 = "aadbbcbcac"
Output: true
Explanation: Interleave "aa" + "dbbc" + "bc" + "a" + "c" to form "aadbbcbcac".
```

---

## Optimal Approach: Implicit-Index Rolling 1D Prefix-Match DP ($O(\min(M, N))$ Space)

### 1. Core Intuition

First check `s1.size() + s2.size() == s3.size()`. When matching the first `i` characters of `s1` and the first `j` characters of `s2`, the index in `s3` is **uniquely determined as `i + j - 1`**—requiring only a 2D state `(i, j)`, which compresses directly to a **1D boolean row `dp(n + 1, false)`**:
- `dp[j]` is `true` iff prefix `s1[0 .. i - 1]` and `s2[0 .. j - 1]` can interleave to form `s3[0 .. i + j - 1]`:
  $$\text{dp}[j] = \big(\text{dp}[j] \;\land\; s_1[i - 1] == s_3[i + j - 1]\big) \;\;\lor\;\; \big(\text{dp}[j - 1] \;\land\; s_2[j - 1] == s_3[i + j - 1]\big)$$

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
            swap(s1, s2);
        }

        int m = static_cast<int>(s1.size());
        int n = static_cast<int>(s2.size());
        vector<bool> dp(n + 1, false);
        dp[0] = true;

        // Initialize row 0: matching s3 prefix using s2 only
        for (int j = 1; j <= n; ++j) {
            dp[j] = dp[j - 1] && (s2[j - 1] == s3[j - 1]);
        }

        for (int i = 1; i <= m; ++i) {
            dp[0] = dp[0] && (s1[i - 1] == s3[i - 1]);
            for (int j = 1; j <= n; ++j) {
                char target = s3[i + j - 1];
                bool takeFromS1 = dp[j] && (s1[i - 1] == target);
                bool takeFromS2 = dp[j - 1] && (s2[j - 1] == target);
                dp[j] = takeFromS1 || takeFromS2;
            }
        }

        return dp[n];
    }
};
```

### 3. Detailed Dry Run

**Input:** `s1 = "aab"`, `s2 = "axy"`, `s3 = "aaxaby"` (`m = 3, n = 3`)

- Init (`i = 0`, `s2 = "axy"` vs `s3 = "aax..."`): `dp = {1, 1, 0, 0}`.
- `i = 1 ('a')`:
  - `j = 0`: `dp[0] = 1 && ('a' == 'a') = 1`.
  - `j = 1`: `(dp[1] && 'a'=='a') || (dp[0] && 'a'=='a') = 1`.
  - `j = 2`: `(0 && 'a'=='x') || (1 && 'x'=='x') = 1`.
  - `j = 3`: `(0 && 'a'=='a') || (1 && 'y'=='a') = 0` (`dp = {1, 1, 1, 0}`).
- `i = 2 ('a')`: `dp = {1, 1, 1, 0}` (`j = 2` matches `'a' == 'a'`).
- `i = 3 ('b')`: `j = 2` matches `'b' == 'b'` (`dp[2] = 1`), then `j = 3` matches `'y' == 'y'` (`dp[3] = 1`).

**Final Output:** `true`

### 4. Why This Works

Note that the alternating-substring-count condition (`|chunks(s1) - chunks(s2)| <= 1`) is automatically satisfied by *every* character-by-character merge of `s1` and `s2`, because maximal contiguous runs of `s1` and `s2` strictly alternate whenever adjacent characters switch strings!

### 5. Important Edge Cases & Follow-Ups

- **Length mismatch (`s1 = "a", s2 = "b", s3 = "abc"`):** Caught immediately in $O(1)$ by `s1.size() + s2.size() != s3.size()`.
- **All strings empty (`s1 = "", s2 = "", s3 = ""`):** `dp[0] = true` returns `true`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(M \cdot N)$ | Evaluates all `(i, j)` prefix states in $O(1)$ time each. |
| **Space** | $O(\min(M, N))$ | Swapping the shorter string into `s2` compresses space to a single 1D boolean vector. |

> **Interview Pattern:** Coupled-Index 2-Sequence Merge (`k = i + j - 1` eliminates the 3rd state dimension `k`).
