---
title: Maximum Number of Vowels in a Substring of Given Length
order: 4
subsection: Sliding Window
difficulty: Medium
tags: [dsa, cpp, sliding-window, string]
---

# LeetCode 1456 — Maximum Number of Vowels in a Substring of Given Length

**LeetCode:** [#1456 Maximum Number of Vowels in a Substring of Given Length](https://leetcode.com/problems/maximum-number-of-vowels-in-a-substring-of-given-length/) · Medium

## Problem

Given a string `s` and an integer `k`, return the maximum number of vowel letters (`'a'`, `'e'`, `'i'`, `'o'`, `'u'`) in any substring of `s` with length `k`.

**Example:**
```text
Input:  s = "abciiidef", k = 3
Output: 3
Explanation: The substring "iii" contains 3 vowel letters.
```

---

## Optimal Approach: Fixed-Size Sliding Window with Running Vowel Count

### 1. Core Intuition

Treat each character as a binary indicator: `1` if it is a vowel (`a, e, i, o, u`), and `0` otherwise. Maintaining the count of vowels in a fixed window of size `k` works identically to **Maximum Average Subarray I**:
1. Count vowels in the initial prefix `s[0..k-1]`.
2. Slide right from `i = k` to `n - 1`: add `1` if `s[i]` is a vowel, subtract `1` if `s[i - k]` is a vowel, and update `maxVowels`.
3. If `maxVowels == k`, we have hit the theoretical ceiling and can return `k` immediately.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <string>
using namespace std;

class Solution {
    bool isVowel(char c) {
        return c == 'a' || c == 'e' || c == 'i' || c == 'o' || c == 'u';
    }

public:
    int maxVowels(string s, int k) {
        int vowels = 0;

        // Count vowels in the initial window [0..k-1]
        for (int i = 0; i < k; ++i) {
            if (isVowel(s[i])) ++vowels;
        }

        int best = vowels;
        if (best == k) return k;

        // Slide the window across the remainder of s
        for (int i = k; i < static_cast<int>(s.size()); ++i) {
            if (isVowel(s[i])) ++vowels;
            if (isVowel(s[i - k])) --vowels;

            best = max(best, vowels);
            if (best == k) return k;  // Early exit: cannot exceed window length k
        }

        return best;
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "abciiidef"`, `k = 3`

- **Initial Window (`"abc"`):** `'a'` is a vowel $\rightarrow$ `vowels = 1, best = 1`.
- **`i = 3` (`"bci"`):** add `'i'` (`+1`), remove `'a'` (`-1`) $\rightarrow$ `vowels = 1, best = 1`.
- **`i = 4` (`"cii"`):** add `'i'` (`+1`), remove `'b'` (`0`) $\rightarrow$ `vowels = 2, best = 2`.
- **`i = 5` (`"iii"`):** add `'i'` (`+1`), remove `'c'` (`0`) $\rightarrow$ `vowels = 3, best = 3`.
  - `best == k (3)` triggers early exit and returns `3`.

### 4. Why This Works

Every substring of length `k` is evaluated in $O(1)$ update time by adding the entering character's vowel contribution and removing the outgoing character's contribution.

### 5. Important Edge Cases

- **Zero vowels in string:** `s = "rhythms", k = 3` $\rightarrow$ `vowels` stays `0`, returns `0`.
- **Window size `k = 1`:** `s = "leetcode", k = 1` $\rightarrow$ hits `'e'` at index `1` and returns `1` immediately.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass over `s` with $O(1)$ vowel checks per character. |
| **Space** | $O(1)$ | Only two integer counters (`vowels` and `best`). |

&gt; **Interview Pattern:** Fixed-Window Indicator Sum. Counting matching elements inside a fixed-length window is equivalent to sliding a sum over a `0/1` indicator function—always check for an early exit when the count hits `k`.
