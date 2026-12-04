---
title: Valid Palindrome
order: 7
subsection: Two Pointers
difficulty: Easy
tags: [dsa, cpp, two-pointers, string]
---

# LeetCode 125 — Valid Palindrome

**LeetCode:** [#125 Valid Palindrome](https://leetcode.com/problems/valid-palindrome/) · Easy

## Problem

A phrase is a **palindrome** if, after converting all uppercase letters into lowercase letters and removing all non-alphanumeric characters, it reads the same forward and backward. Alphanumeric characters include letters and numbers.

Given a string `s`, return `true` if it is a palindrome, or `false` otherwise.

**Example:**
```text
Input:  s = "A man, a plan, a canal: Panama"
Output: true
Explanation: "amanaplanacanalpanama" is a palindrome.
```

---

## Optimal Approach: In-Place Converging Two Pointers

### 1. Core Intuition

Building a cleaned copy of `s` requires $O(n)$ extra memory. Instead, place `left = 0` at the beginning and `right = n - 1` at the end of `s` directly:
1. Advance `left` forward while `s[left]` is not alphanumeric (`!isalnum`).
2. Move `right` backward while `s[right]` is not alphanumeric.
3. Compare `tolower(s[left])` with `tolower(s[right])`. If they differ, return `false`; otherwise step both inward.

### 2. Optimal C++ Solution

```cpp
#include <cctype>
#include <string>
using namespace std;

class Solution {
public:
    bool isPalindrome(string s) {
        int left = 0;
        int right = static_cast<int>(s.size()) - 1;

        while (left < right) {
            // Skip non-alphanumeric characters from both ends
            while (left < right && !isalnum(static_cast<unsigned char>(s[left]))) {
                ++left;
            }
            while (left < right && !isalnum(static_cast<unsigned char>(s[right]))) {
                --right;
            }

            if (tolower(static_cast<unsigned char>(s[left])) !=
                tolower(static_cast<unsigned char>(s[right]))) {
                return false;
            }

            ++left;
            --right;
        }

        return true;
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "race a car"`  
**Initially:** `left = 0`, `right = 9`

- **Iteration 1:** `s[0] = 'r'`, `s[9] = 'r'` $\rightarrow$ `'r' == 'r'`, `left = 1`, `right = 8`.
- **Iteration 2:** `s[1] = 'a'`, `s[8] = 'a'` $\rightarrow$ `'a' == 'a'`, `left = 2`, `right = 7`.
- **Iteration 3:** `s[2] = 'c'`, `s[7] = 'c'` $\rightarrow$ `'c' == 'c'`, `left = 3`, `right = 6`.
- **Iteration 4:** `s[3] = 'e'`, `s[6] = ' '` (skipped $\rightarrow$ `right = 5`, `s[5] = 'a'`).
  - Compare `'e'` vs `'a'` $\rightarrow$ mismatch! Immediately return `false`.

### 4. Why This Works

At the start of every outer iteration, all alphanumeric characters to the left of `left` and to the right of `right` have already been paired and verified equal. The inner `while (left < right && ...)` guards ensure `left` and `right` never cross out of bounds when skipping punctuation.

### 5. Important Edge Cases

- **Only punctuation/spaces:** `s = "., "` $\rightarrow$ inner loops advance `left` until `left == right`, outer loop exits and returns `true`.
- **Digits are alphanumeric:** `s = "0P"` $\rightarrow$ `'0'` is kept by `isalnum` and compared against `'p'`, returning `false` (a common bug is checking `isalpha` instead of `isalnum`).
- **Signed `char` safety:** Casting to `unsigned char` before calling `<cctype>` functions (`isalnum`, `tolower`) prevents undefined behavior on negative ASCII/extended bytes.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Each character in `s` is inspected at most once by `left` or `right`. |
| **Space** | $O(1)$ | Operates directly on the input string without allocating a filtered buffer. |

&gt; **Interview Pattern:** In-Place Filtered Two Pointers. When validating symmetry with character-skipping rules, advance pointers past ignored characters inside the converging loop rather than preprocessing a new string.
