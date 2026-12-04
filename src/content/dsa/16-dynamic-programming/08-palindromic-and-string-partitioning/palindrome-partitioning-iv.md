---
title: Palindrome Partitioning IV
order: 1072
difficulty: Hard
leetcode: https://leetcode.com/problems/palindrome-partitioning-iv/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, palindrome, string]
subsection: "Dynamic Programming - Palindromic and String Partitioning"
---

# LeetCode 1745 — Palindrome Partitioning IV

**LeetCode:** [Palindrome Partitioning IV](https://leetcode.com/problems/palindrome-partitioning-iv/)

## Problem

Given a string `s`, return `true` *if it is possible to split the string `s` into three **non-empty** palindromic substrings. Otherwise, return `false`*.

**Example:**
```text
Input:  s = "abcbdd"
Output: true
Explanation: "abcbdd" splits into "a" + "bcb" + "dd" (three non-empty palindromes).
```

---

## Optimal Approach: 2D Palindrome Oracle + Two-Cut Split Enumeration ($O(n^2)$)

### 1. Core Intuition

Splitting `s` into **three non-empty substrings** requires choosing exactly **two cut boundaries** `(i, j)` (`0 <= i < j - 1` and `j <= n - 1`), partitioning `s` into:
$$\underbrace{s[0 \dots i]}_{\text{Part 1}} \;\;+\;\; \underbrace{s[i + 1 \dots j - 1]}_{\text{Part 2}} \;\;+\;\; \underbrace{s[j \dots n - 1]}_{\text{Part 3}}$$
Precompute `isPal[l][r]` for all `0 <= l <= r < n` in $O(n^2)$ time, then check all $\binom{n - 1}{2}$ cut pairs `(i, j)` in $O(1)$ per pair!

### 2. Optimal C++ Solution

```cpp
#include <string>
#include <vector>
using namespace std;

class Solution {
public:
    bool checkPartitioning(string s) {
        int n = static_cast<int>(s.size());
        vector<vector<bool>> isPal(n, vector<bool>(n, false));

        for (int l = n - 1; l >= 0; --l) {
            for (int r = l; r < n; ++r) {
                if (s[l] == s[r] && (r - l <= 2 || isPal[l + 1][r - 1])) {
                    isPal[l][r] = true;
                }
            }
        }

        // Split into s[0..i], s[i+1..j-1], and s[j..n-1]
        for (int i = 0; i <= n - 3; ++i) {
            if (!isPal[0][i]) {
                continue;
            }
            for (int j = i + 2; j <= n - 1; ++j) {
                if (isPal[i + 1][j - 1] && isPal[j][n - 1]) {
                    return true;
                }
            }
        }

        return false;
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "abcbdd"` (`n = 6`)

- `i = 0`: `isPal[0][0]` (`"a"`) is `true`.
  - `j = 2`: `isPal[1][1]` (`"b"`), `isPal[2][5]` (`"cbdd"` = false).
  - `j = 3`: `isPal[1][2]` (`"bc"` = false).
  - `j = 4`: `isPal[1][3]` (`"bcb"` = true) and `isPal[4][5]` (`"dd"` = true) $\rightarrow$ returns `true`!

**Final Output:** `true`

### 4. Why This Works

Checking `if (!isPal[0][i]) continue;` prunes all invalid prefix cuts before scanning `j`, while `j >= i + 2` guarantees the middle substring `s[i + 1 .. j - 1]` has length at least `1`.

### 5. Important Edge Cases & Follow-Ups

- **Minimum length (`n == 3`, e.g., `s = "abc"`):** Only `(i = 0, j = 2)` is tested (`"a"`, `"b"`, `"c"`), returning `true`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n^2)$ | $O(n^2)$ 2D DP table construction plus $O(n^2)$ two-cut pair enumeration. |
| **Space** | $O(n^2)$ | Stores `n x n` boolean lookup table `isPal`. |

> **Interview Pattern:** Fixed-Small-$k$ Partitioning via 2D Palindrome Oracle (when $k = 3$, enumerating $\binom{n - 1}{2}$ split points directly in $O(n^2)$ beats $O(k \cdot n^2)$ general DP).
