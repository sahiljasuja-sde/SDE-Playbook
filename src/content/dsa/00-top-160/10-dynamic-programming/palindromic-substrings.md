---
title: Palindromic Substrings
order: 107
subsection: "Dynamic Programming"
difficulty: Medium
leetcode: https://leetcode.com/problems/palindromic-substrings/
tags: [dsa, cpp, faang-160, dynamic-programming, two-pointers, string]
---

# LeetCode 647 — Palindromic Substrings

**LeetCode:** [Palindromic Substrings](https://leetcode.com/problems/palindromic-substrings/)

## Problem

Given a string `s`, return the **number of palindromic substrings** in it. Substrings with different start indexes or end indexes are counted as different substrings even if they consist of the same characters.

**Example:**
```text
Input:  s = "aaa"
Output: 6
Explanation: Six palindromic substrings: "a" (idx 0), "a" (idx 1), "a" (idx 2), "aa" (0..1), "aa" (1..2), and "aaa" (0..2).
```

---

## Optimal Approach: Expand Around Center Palindrome Counter ($O(1)$ Space)

### 1. Core Intuition

Every palindromic substring in `s` has a unique center (either `s[i]` for odd-length palindromes or `(s[i], s[i + 1])` for even-length palindromes). As we expand outward from a center `(left, right)`, **each successful character match `s[left] == s[right]` discovers one distinct valid palindrome**:
1. Define `countFromCenter(s, left, right)` that increments `++count` while `left >= 0 && right < n && s[left] == s[right]`, expanding `--left` and `++right`.
2. Sum `countFromCenter(s, i, i) + countFromCenter(s, i, i + 1)` across every index `i` from `0` to `n - 1`.

### 2. Optimal C++ Solution

```cpp
#include <string>
using namespace std;

class Solution {
    int countFromCenter(const string& s, int left, int right) {
        int n = static_cast<int>(s.size());
        int count = 0;
        while (left >= 0 && right < n && s[left] == s[right]) {
            ++count;
            --left;
            ++right;
        }
        return count;
    }

public:
    int countSubstrings(string s) {
        int n = static_cast<int>(s.size());
        int total = 0;

        for (int i = 0; i < n; ++i) {
            total += countFromCenter(s, i, i);     // Odd-length palindromes
            total += countFromCenter(s, i, i + 1); // Even-length palindromes
        }

        return total;
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "aaa"`

- `i = 0`: `countFromCenter(0, 0) = 1` (`"a"`), `countFromCenter(0, 1) = 1` (`"aa"`).
- `i = 1`: `countFromCenter(1, 1) = 2` (`"a"`, `"aaa"`), `countFromCenter(1, 2) = 1` (`"aa"`).
- `i = 2`: `countFromCenter(2, 2) = 1` (`"a"`), `countFromCenter(2, 3) = 0`.
- `total = 1 + 1 + 2 + 1 + 1 + 0 = 6`.

**Final Output:** `6`

### 4. Why This Works

Because every non-empty substring `[l, r]` has a unique midpoint `((l + r) / 2, (l + r + 1) / 2)`, enumerating all $2n - 1$ centers counts every palindromic substring once and only once without a `dp[l][r]` table.

### 5. Important Edge Cases & Follow-Ups

- **All distinct characters (`s = "abc"`):** Only odd single-character centers match once each, returning `3`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n^2)$ | Evaluates $2n - 1$ centers, each expanding at most $n / 2$ steps. |
| **Space** | $O(1)$ | Constant auxiliary variables (no $O(n^2)$ DP matrix required). |

> **Interview Pattern:** Center-Expansion Counting (`++count` on every `s[left] == s[right]` match). Direct sister problem to LC 5 (Longest Palindromic Substring).
