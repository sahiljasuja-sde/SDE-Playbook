---
title: Longest Palindromic Substring
order: 106
subsection: "Dynamic Programming"
difficulty: Medium
leetcode: https://leetcode.com/problems/longest-palindromic-substring/
tags: [dsa, cpp, faang-160, dynamic-programming, two-pointers, string]
---

# LeetCode 5 — Longest Palindromic Substring

**LeetCode:** [Longest Palindromic Substring](https://leetcode.com/problems/longest-palindromic-substring/)

## Problem

Given a string `s`, return the **longest palindromic substring** in `s`.

**Example:**
```text
Input:  s = "babad"
Output: "bab"
Explanation: "aba" is also a valid answer; expanding outward from all 2n - 1 centers finds the longest palindrome in O(1) space.
```

---

## Optimal Approach: Expand Around Center ($O(n^2)$ Time, $O(1)$ Space)

### 1. Core Intuition

Every palindrome mirrors symmetrically around its center—either a **single character** `s[i]` (odd length, $n$ centers) or the **gap between two adjacent characters** `s[i]` and `s[i + 1]` (even length, $n - 1$ centers):
1. Write a helper `expand(s, left, right)` that decrements `--left` and increments `++right` while `left >= 0 && right < n && s[left] == s[right]`, returning the palindrome length `right - left - 1`.
2. For each index `i` from `0` to `n - 1`:
   - Compute `len1 = expand(s, i, i)` (odd) and `len2 = expand(s, i, i + 1)` (even).
   - Let `bestLen = max(len1, len2)`. If `bestLen > maxLen`, update `maxLen = bestLen` and `start = i - (bestLen - 1) / 2` (which works uniformly for both odd and even lengths!).
3. Return `s.substr(start, maxLen)`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <string>
using namespace std;

class Solution {
    int expand(const string& s, int left, int right) {
        int n = static_cast<int>(s.size());
        while (left >= 0 && right < n && s[left] == s[right]) {
            --left;
            ++right;
        }
        return right - left - 1;
    }

public:
    string longestPalindrome(string s) {
        int n = static_cast<int>(s.size());
        if (n <= 1) return s;

        int start = 0;
        int maxLen = 1;

        for (int i = 0; i < n; ++i) {
            int oddLen = expand(s, i, i);
            int evenLen = expand(s, i, i + 1);
            int len = max(oddLen, evenLen);

            if (len > maxLen) {
                maxLen = len;
                start = i - (len - 1) / 2;
            }
        }

        return s.substr(start, maxLen);
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "cbbd"`

- `i = 0 ('c')`: `oddLen = 1`, `evenLen = 0` (`maxLen = 1, start = 0`).
- `i = 1 ('b')`: `oddLen = 1`, `evenLen = expand(1, 2)` matches `'b' == 'b'` $\rightarrow$ `evenLen = 2`!
  - `len = 2 > 1` $\rightarrow$ `maxLen = 2`, `start = 1 - (2 - 1) / 2 = 1`.
- `i = 2 ('b')`, `i = 3 ('d')`: lengths `1`.
- Returns `s.substr(1, 2) = "bb"`.

**Final Output:** `"bb"`

### 4. Why This Works

Unlike the $O(n^2)$-space 2D boolean DP table `dp[l][r]`, expanding outward from all $2n - 1$ centers achieves identical $O(n^2)$ worst-case time while eliminating the $n \times n$ matrix allocation.

### 5. Important Edge Cases & Follow-Ups

- **Single-character string (`s = "a"`):** Returns `"a"`.
- **Follow-up — $O(n)$ linear-time algorithm:** Mention **Manacher's Algorithm**, which inserts `#` delimiters to unify odd/even centers and reuses mirror palindrome radii in $O(n)$ time.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n^2)$ | Tests $2n - 1$ centers, each expanding at most $n / 2$ steps outward. |
| **Space** | $O(1)$ | Uses only index pointers (`start`, `maxLen`, `left`, `right`). |

> **Interview Pattern:** Dual-Parity Center Expansion (`expand(i, i)` + `expand(i, i + 1)` with `start = i - (len - 1) / 2`). Beats 2D DP on space ($O(1)$ vs $O(n^2)$) and is far cleaner to code bug-free than Manacher's.
