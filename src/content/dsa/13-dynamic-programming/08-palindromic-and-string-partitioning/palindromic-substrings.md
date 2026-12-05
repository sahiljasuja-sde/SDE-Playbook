---
title: Palindromic Substrings
order: 1068
difficulty: Medium
leetcode: https://leetcode.com/problems/palindromic-substrings/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, palindrome, two-pointers, string]
subsection: "Dynamic Programming - Palindromic and String Partitioning"
---

# LeetCode 647 — Palindromic Substrings

**LeetCode:** [Palindromic Substrings](https://leetcode.com/problems/palindromic-substrings/)

## Problem

Given a string `s`, return *the number of **palindromic substrings** in it*. A string is a **palindrome** when it reads the same backward as forward. A **substring** is a contiguous sequence of characters within the string.

**Example:**
```text
Input:  s = "aaa"
Output: 6
Explanation: Six palindromic substrings: "a", "a", "a", "aa", "aa", "aaa".
```

---

## Optimal Approach: Odd/Even Center-Expansion Counting ($O(1)$ Space)

### 1. Core Intuition

Every contiguous palindromic substring `s[l .. r]` corresponds bijectively to one step of outward expansion from its unique center:
- Expand odd-length centers `(i, i)` and even-length centers `(i, i + 1)` for `0 <= i < n`.
- Each time `s[l] == s[r]` holds inside bounds, increment `count` by `1` and widen `(--l, ++r)`.

### 2. Optimal C++ Solution

```cpp
#include <string>
using namespace std;

class Solution {
public:
    int countSubstrings(string s) {
        int n = static_cast<int>(s.size());
        int count = 0;

        auto countFromCenter = [&](int l, int r) {
            while (l >= 0 && r < n && s[l] == s[r]) {
                ++count;
                --l;
                ++r;
            }
        };

        for (int i = 0; i < n; ++i) {
            countFromCenter(i, i);     // Odd-length palindromes
            countFromCenter(i, i + 1); // Even-length palindromes
        }

        return count;
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "aaa"` (`n = 3`)

- `i = 0`: `(0,0)` (`"a"`) + `(0,1)` (`"aa"`) $\rightarrow$ `count = 2`.
- `i = 1`: `(1,1)` (`"a"`), `(0,2)` (`"aaa"`) + `(1,2)` (`"aa"`) $\rightarrow$ `count = 5`.
- `i = 2`: `(2,2)` (`"a"`) + `(2,3)` (out of bounds) $\rightarrow$ `count = 6`.

**Final Output:** `6`

### 4. Why This Works

Distinct index intervals `[l, r]` have distinct midpoints `(l + r) / 2.0`, guaranteeing every palindromic substring occurrence is visited and counted exactly once.

### 5. Important Edge Cases & Follow-Ups

- **All distinct characters (`s = "abc"`):** Only the `n` single-character centers succeed, returning `n = 3`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n^2)$ | Worst-case $O(n)$ expansions per center across `2n - 1` centers. |
| **Space** | $O(1)$ | Constant scalar counters only. |

> **Interview Pattern:** Bijective Center Enumeration (`++count` on every valid `s[l] == s[r]` expansion step).
