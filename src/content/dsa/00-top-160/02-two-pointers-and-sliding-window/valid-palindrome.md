---
title: Valid Palindrome
order: 13
subsection: "Two Pointers & Sliding Window"
difficulty: Easy
leetcode: https://leetcode.com/problems/valid-palindrome/
tags: [dsa, cpp, faang-160, two-pointers, string]
---

# LeetCode 125 — Valid Palindrome

**LeetCode:** [Valid Palindrome](https://leetcode.com/problems/valid-palindrome/)

## Problem

A phrase is a **palindrome** if, after converting all uppercase letters into lowercase letters and removing all non-alphanumeric characters, it reads the same forward and backward. Alphanumeric characters include letters and numbers. Given a string `s`, return `true` if it is a palindrome, or `false` otherwise.

**Example:**
```text
Input:  s = "A man, a plan, a canal: Panama"
Output: true
Explanation: "amanaplanacanalpanama" is a palindrome.
```

---

## Optimal Approach: Converging Two Pointers (In-Place Filtering)

### 1. Core Intuition

Instead of allocating a filtered copy of `s` ($O(n)$ extra space), place two pointers at opposite ends (`l = 0` and `r = n - 1`) and advance them inward while skipping non-alphanumeric characters on the fly:
1. While `l < r` and `!isalnum(s[l])`, increment `++l`.
2. While `l < r` and `!isalnum(s[r])`, decrement `--r`.
3. Compare `tolower(s[l])` and `tolower(s[r])`; return `false` immediately on any mismatch.
4. Move both pointers inward (`++l`, `--r`) until `l >= r`.

### 2. Optimal C++ Solution

```cpp
#include <cctype>
#include <string>
using namespace std;

class Solution {
public:
    bool isPalindrome(string s) {
        int l = 0;
        int r = static_cast<int>(s.size()) - 1;

        while (l < r) {
            while (l < r && !isalnum(static_cast<unsigned char>(s[l]))) {
                ++l;
            }
            while (l < r && !isalnum(static_cast<unsigned char>(s[r]))) {
                --r;
            }
            if (tolower(static_cast<unsigned char>(s[l])) !=
                tolower(static_cast<unsigned char>(s[r]))) {
                return false;
            }
            ++l;
            --r;
        }

        return true;
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "race a car"`

- `l = 0 ('r'), r = 9 ('r')` $\rightarrow$ match $\rightarrow$ `l = 1, r = 8`.
- `l = 1 ('a'), r = 8 ('a')` $\rightarrow$ match $\rightarrow$ `l = 2, r = 7`.
- `l = 2 ('c'), r = 7 ('c')` $\rightarrow$ match $\rightarrow$ `l = 3, r = 6`.
- `l = 3 ('e'), r = 6 (' ')` $\rightarrow$ `r` skips space to `r = 5 ('a')` $\rightarrow$ `'e' != 'a'` $\rightarrow$ returns `false`.

**Final Output:** `false`

### 4. Why This Works

Casting `char` to `unsigned char` before calling `<cctype>` helpers (`isalnum`, `tolower`) prevents undefined behavior when `char` is signed and negative byte values appear, while `l < r` guards every inner pointer advance.

### 5. Important Edge Cases & Follow-Ups

- **Only punctuation/spaces (`s = "., "`):** `l` and `r` meet without any comparison mismatch and return `true`.
- **Digits included (`s = "0P"`):** `isalnum('0')` is true, so `'0' != 'p'` properly returns `false`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Each pointer `l` and `r` moves monotonically across `s` at most once. |
| **Space** | $O(1)$ | Filters and compares characters in-place without allocating an auxiliary string. |

> **Interview Pattern:** Symmetric Converging Pointers (`l = 0, r = n - 1`). Always guard inner skip loops with `l < r` and cast `char` to `unsigned char` for `<cctype>` functions.
