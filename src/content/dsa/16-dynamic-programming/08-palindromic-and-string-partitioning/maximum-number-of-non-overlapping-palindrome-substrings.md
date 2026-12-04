---
title: Maximum Number of Non-Overlapping Palindrome Substrings
order: 1074
difficulty: Hard
leetcode: https://leetcode.com/problems/maximum-number-of-non-overlapping-palindrome-substrings/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, palindrome, greedy, string]
subsection: "Dynamic Programming - Palindromic and String Partitioning"
---

# LeetCode 2472 — Maximum Number of Non-Overlapping Palindrome Substrings

**LeetCode:** [Maximum Number of Non-Overlapping Palindrome Substrings](https://leetcode.com/problems/maximum-number-of-non-overlapping-palindrome-substrings/)

## Problem

You are given a string `s` and a **positive** integer `k`. Select a set of **non-overlapping** substrings from the string `s` that satisfy the following conditions:
- The **length** of each substring is **at least** `k`.
- Each substring is a **palindrome**.

Return *the **maximum** number of substrings in an optimal selection*. A **substring** is a contiguous sequence of characters within a string.

**Example:**
```text
Input:  s = "abaccdbbd", k = 3
Output: 2
Explanation: Select non-overlapping palindromes "aba" (length 3) and "dbbd" (length 4) -> 2 substrings.
```

---

## Optimal Approach: Minimal-Length (`k` or `k + 1`) Center Check + 1D Prefix DP ($O(n \cdot k)$ Time, $O(n)$ Space)

### 1. Core Intuition

**Key Structural Lemma:** Every palindrome of length `L >= k + 2` contains a concentric inner palindrome of length **`k`** (when `L - k` is even) or **`k + 1`** (when `L - k` is odd). Because a shorter palindrome occupies strictly fewer indices, **an optimal solution never needs any palindrome longer than `k + 1`**!

Maintain `dp[i]` = maximum number of valid non-overlapping palindromes inside prefix `s[0 .. i - 1]` (`dp[0] = 0`):
1. **Skip `s[i - 1]`:** `dp[i] = dp[i - 1]`.
2. **End a length-`k` palindrome at `i - 1` (`i >= k`):** If `s[i - k .. i - 1]` is a palindrome, `dp[i] = max(dp[i], 1 + dp[i - k])`.
3. **End a length-`(k + 1)` palindrome at `i - 1` (`i >= k + 1`):** If `s[i - k - 1 .. i - 1]` is a palindrome, `dp[i] = max(dp[i], 1 + dp[i - k - 1])`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

class Solution {
    static bool isPalindrome(const string& s, int l, int r) {
        while (l < r) {
            if (s[l++] != s[r--]) {
                return false;
            }
        }
        return true;
    }

public:
    int maxPalindromes(string s, int k) {
        int n = static_cast<int>(s.size());
        vector<int> dp(n + 1, 0);

        for (int i = k; i <= n; ++i) {
            dp[i] = dp[i - 1];
            if (isPalindrome(s, i - k, i - 1)) {
                dp[i] = max(dp[i], 1 + dp[i - k]);
            }
            if (i >= k + 1 && isPalindrome(s, i - k - 1, i - 1)) {
                dp[i] = max(dp[i], 1 + dp[i - k - 1]);
            }
        }

        return dp[n];
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "abaccdbbd"`, `k = 3` (`n = 9`)

- Init: `dp = {0, 0, 0, 0, 0, 0, 0, 0, 0, 0}`.
- `i = 3`: `s[0..2] = "aba"` (palindrome) $\rightarrow$ `dp[3] = 1 + dp[0] = 1`.
- `i = 4..8`: neither length-3 nor length-4 suffix is a palindrome $\rightarrow$ `dp[4..8] = 1`.
- `i = 9`: `s[6..8] = "bbd"` (false), `s[5..8] = "dbbd"` (length `4 = k + 1` palindrome!) $\rightarrow$ `dp[9] = max(1, 1 + dp[5]) = 1 + 1 = 2`.

**Final Output:** `2`

### 4. Why This Works

Checking only lengths `k` and `k + 1` at each endpoint `i - 1` avoids precomputing an $O(n^2)$ palindrome table while remaining 100% exact even when `k == 1` (since length `2` even palindromes like `"bb"` are covered by `k + 1`).

### 5. Important Edge Cases & Follow-Ups

- **`k == 1` (`s = "abac"`):** Every single character has length `1 = k`, so `dp[4] = 4`.
- **Follow-up — Strict $O(n)$ Time:** Precompute `isPal` via center expansion (stopping each center as soon as length reaches `k + 1`) to achieve $O(n)$ time and $O(n)$ space.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \cdot k)$ | Evaluates at most two palindrome checks of length `k` and `k + 1` at each prefix `i`. |
| **Space** | $O(n)$ | Single 1D integer DP table of size `n + 1`. |

> **Interview Pattern:** Length-Minimality Reduction (`>= k` palindrome $\implies$ concentric `k` or `k + 1` palindrome exists inside it).
