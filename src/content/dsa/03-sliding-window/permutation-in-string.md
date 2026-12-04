---
title: Permutation in String
order: 2
subsection: Sliding Window
difficulty: Medium
tags: [dsa, cpp, sliding-window, string, hashing]
---

# LeetCode 567 — Permutation in String

**LeetCode:** [#567 Permutation in String](https://leetcode.com/problems/permutation-in-string/) · Medium

## Problem

Given two strings `s1` and `s2`, return `true` if `s2` contains a **permutation** of `s1`, or `false` otherwise. In other words, return `true` if one of `s1`'s permutations is a contiguous substring of `s2`.

**Example:**
```text
Input:  s1 = "ab", s2 = "eidbaooo"
Output: true
Explanation: s2 contains one permutation of s1 ("ba").
```

---

## Optimal Approach: Fixed-Size Window + Frequency Vector Matching

### 1. Core Intuition

Two strings are permutations (anagrams) of each other if and only if they have the **exact same length** and **identical character frequencies**.

Instead of generating $k!$ permutations of `s1`, slide a fixed window of size `k = s1.size()` across `s2`:
1. Maintain `freq1[26]` for `s1` and `freq2[26]` for the current `k`-length substring of `s2`.
2. On each step `i >= k`, increment the count of entering character `s2[i]` and decrement the count of leaving character `s2[i - k]`.
3. Compare `freq1 == freq2` in $O(26) = O(1)$ time.

### 2. Optimal C++ Solution

```cpp
#include <array>
#include <string>
using namespace std;

class Solution {
public:
    bool checkInclusion(string s1, string s2) {
        int k = static_cast<int>(s1.size());
        int n = static_cast<int>(s2.size());
        if (k > n) return false;

        array<int, 26> freq1{};
        array<int, 26> freq2{};

        // Build initial window of size k
        for (int i = 0; i < k; ++i) {
            ++freq1[s1[i] - 'a'];
            ++freq2[s2[i] - 'a'];
        }

        if (freq1 == freq2) return true;

        // Slide fixed window across s2
        for (int i = k; i < n; ++i) {
            ++freq2[s2[i] - 'a'];      // Add entering character
            --freq2[s2[i - k] - 'a'];  // Remove leaving character

            if (freq1 == freq2) return true;
        }

        return false;
    }
};
```

### 3. Detailed Dry Run

**Input:** `s1 = "ab"`, `s2 = "eidbaooo"` (`k = 2, n = 8`)  
**Target `freq1`:** `{a: 1, b: 1}`

- **Initial Window (`i = 0..1`, `"ei"`):** `freq2 = {e: 1, i: 1}` $\neq$ `freq1`.
- **`i = 2` (`"id"`):** add `'d'`, remove `'e'` $\rightarrow$ `freq2 = {d: 1, i: 1}` $\neq$ `freq1`.
- **`i = 3` (`"db"`):** add `'b'`, remove `'i'` $\rightarrow$ `freq2 = {b: 1, d: 1}` $\neq$ `freq1`.
- **`i = 4` (`"ba"`):** add `'a'`, remove `'d'` $\rightarrow$ `freq2 = {a: 1, b: 1}` $==$ `freq1`!
  - Immediately return `true`.

### 4. Why This Works

Any valid permutation inside `s2` must occupy a contiguous slice of length `k`. Sliding a `k`-wide window inspects every possible slice of length `k` while keeping `freq2` synchronized in $O(1)$ per slide.

### 5. Important Edge Cases

- **`s1` longer than `s2`:** `s1 = "abcd", s2 = "ab"` $\rightarrow$ `k > n` returns `false` immediately before indexing `s2[i]`.
- **Repeated characters in `s1`:** `s1 = "aab", s2 = "cbaebab"` $\rightarrow$ frequency array handles multiplicities (`a: 2, b: 1`) naturally.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(|s_1| + |s_2|)$ | Each character is added/removed once, and `std::array<int, 26>::operator==` compares at most 26 integers. |
| **Space** | $O(1)$ | Two stack-allocated 26-element integer arrays. |

&gt; **Interview Pattern:** Fixed-Window Anagram Signature. Whenever checking for an anagram/permutation of a pattern string inside a text string, slide a window of size `pattern.size()` and compare `array<int, 26>` frequency vectors.
