---
title: Find All Anagrams in a String
order: 3
subsection: Sliding Window
difficulty: Medium
tags: [dsa, cpp, sliding-window, string, hashing]
---

# LeetCode 438 — Find All Anagrams in a String

**LeetCode:** [#438 Find All Anagrams in a String](https://leetcode.com/problems/find-all-anagrams-in-a-string/) · Medium

## Problem

Given two strings `s` and `p`, return an array of all the start indices of `p`'s anagrams in `s`. You may return the answer in any order.

**Example:**
```text
Input:  s = "cbaebabacd", p = "abc"
Output: {0, 6}
Explanation:
The substring with start index = 0 is "cba", which is an anagram of "abc".
The substring with start index = 6 is "bac", which is an anagram of "abc".
```

---

## Optimal Approach: Fixed-Size Sliding Window with Start-Index Recording

### 1. Core Intuition

This is the multi-match extension of **Permutation in String**. Maintain a sliding window of fixed length `m = p.size()` across `s` using two `array<int, 26>` frequency tables (`freqP` and `freqS`).

Whenever `freqS == freqP` at right endpoint `i`, the matching anagram spans `[i - m + 1, i]`, so we push `i - m + 1` into our result vector and keep sliding until the end of `s`.

### 2. Optimal C++ Solution

```cpp
#include <array>
#include <string>
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> findAnagrams(string s, string p) {
        int n = static_cast<int>(s.size());
        int m = static_cast<int>(p.size());
        if (m > n) return {};

        array<int, 26> freqP{};
        array<int, 26> freqS{};

        for (int i = 0; i < m; ++i) {
            ++freqP[p[i] - 'a'];
            ++freqS[s[i] - 'a'];
        }

        vector<int> res;
        if (freqS == freqP) {
            res.push_back(0);
        }

        for (int i = m; i < n; ++i) {
            ++freqS[s[i] - 'a'];      // Include right character
            --freqS[s[i - m] - 'a'];  // Evict leftmost character

            if (freqS == freqP) {
                res.push_back(i - m + 1);
            }
        }

        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "cbaebabacd"`, `p = "abc"` (`n = 10, m = 3`)  
**Target `freqP`:** `{a: 1, b: 1, c: 1}`

- **Initial Window (`i = 0..2`, `"cba"`):** `freqS = {a: 1, b: 1, c: 1} == freqP` $\rightarrow$ `res = {0}`.
- **`i = 3` (`"bae"`):** add `'e'`, remove `'c'` $\rightarrow$ `{a: 1, b: 1, e: 1}` $\neq$ `freqP`.
- **`i = 4` (`"aeb"`):** add `'b'`, remove `'b'` $\rightarrow$ `{a: 1, b: 1, e: 1}` $\neq$ `freqP`.
- **`i = 5` (`"eba"`):** add `'a'`, remove `'a'` $\rightarrow$ `{a: 1, b: 1, e: 1}` $\neq$ `freqP`.
- **`i = 6` (`"bab"`):** add `'b'`, remove `'e'` $\rightarrow$ `{a: 1, b: 2}` $\neq$ `freqP`.
- **`i = 7` (`"aba"`):** add `'a'`, remove `'b'` $\rightarrow$ `{a: 2, b: 1}` $\neq$ `freqP`.
- **`i = 8` (`"bac"`):** add `'c'`, remove `'a'` $\rightarrow$ `{a: 1, b: 1, c: 1} == freqP` $\rightarrow$ push `8 - 3 + 1 = 6` (`res = {0, 6}`).
- **`i = 9` (`"acd"`):** add `'d'`, remove `'b'` $\rightarrow$ `{a: 1, c: 1, d: 1}` $\neq$ `freqP`.

**Final Output:** `{0, 6}`

### 4. Why This Works

Every substring of length `m` in `s` has a bijective mapping to its ending index `i` in `[m - 1, n - 1]`. Incrementally updating `freqS` avoids re-scanning `m` characters at every candidate start index.

### 5. Important Edge Cases

- **Overlapping anagrams:** `s = "abab"`, `p = "ab"` $\rightarrow$ matches at `i = 1` (index `0`), `i = 2` (index `1`), and `i = 3` (index `2`), returning `{0, 1, 2}`.
- **`p` longer than `s`:** Returns `{}` cleanly without out-of-bounds reads.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(|s| + |p|)$ | Single pass over `p` and `s` with $O(26)$ frequency comparisons per index. |
| **Space** | $O(1)$ | Fixed `array<int, 26>` tables (excluding output vector `res`). |

&gt; **Interview Pattern:** Fixed-Window Anagram Search. Use `i - m + 1` to recover the start index of a fixed window of size `m` ending at `i`.
