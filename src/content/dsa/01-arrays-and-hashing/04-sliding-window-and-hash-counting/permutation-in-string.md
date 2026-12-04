---
title: Permutation in String
order: 43
subsection: Sliding Window and Hash Counting
difficulty: Medium
leetcode: https://leetcode.com/problems/permutation-in-string/
tags: [dsa, cpp, hashing, sliding-window, frequency-array]
---

# LeetCode 567 — Permutation in String

**LeetCode:** [Permutation in String](https://leetcode.com/problems/permutation-in-string/)

## Problem

Given two strings `s1` and `s2`, return `true` if `s2` contains a **permutation** of `s1` as a contiguous substring, and `false` otherwise.

**Example:**
```text
Input:  s1 = "ab", s2 = "eidbaooo"
Output: true
Explanation: s2 contains "ba" (indices 3..4), which is a permutation of "ab".
```

---

## Optimal Approach: Fixed-Length Rolling Frequency Signature (`array<int, 26>`)

### 1. Core Intuition

A substring of `s2` of length `m = s1.size()` is a permutation of `s1` **if and only if both share the exact same 26-letter frequency vector**:
1. If `m > s2.size()`, return `false` immediately.
2. Populate `freq1` from `s1` and `freq2` from `s2[0..m-1]`.
3. If `freq1 == freq2`, return `true`.
4. Slide the fixed window `i = m .. n - 1`: add `s2[i]` and remove `s2[i - m]`. Return `true` as soon as `freq1 == freq2`.

### 2. Optimal C++ Solution

```cpp
#include <array>
#include <string>
using namespace std;

class Solution {
public:
    bool checkInclusion(string s1, string s2) {
        int m = static_cast<int>(s1.size());
        int n = static_cast<int>(s2.size());
        if (m > n) return false;

        array<int, 26> freq1{};
        array<int, 26> freq2{};

        for (int i = 0; i < m; ++i) {
            ++freq1[s1[i] - 'a'];
            ++freq2[s2[i] - 'a'];
        }

        if (freq1 == freq2) return true;

        for (int i = m; i < n; ++i) {
            ++freq2[s2[i] - 'a'];
            --freq2[s2[i - m] - 'a'];

            if (freq1 == freq2) return true;
        }

        return false;
    }
};
```

### 3. Detailed Dry Run

**Input:** `s1 = "ab"`, `s2 = "eidbaooo"` (`m = 2, n = 8`)

- **Initial (`"ei"`):** `freq2` (`{e:1, i:1}`) `!= freq1` (`{a:1, b:1}`).
- **`i = 2` (`"id"`):** `freq2 != freq1`.
- **`i = 3` (`"db"`):** `freq2 != freq1`.
- **`i = 4` (`"ba"`):** add `'a'`, remove `'d'` $\rightarrow$ `freq2 == freq1` (`{a:1, b:1}`) $\rightarrow$ immediately return `true`.

### 4. Why This Works

Boolean existence of a permutation is the early-exit sibling of **Find All Anagrams in a String** (LC 438)—returning `true` on the very first matching window.

### 5. Important Edge Cases

- **`s1.size() > s2.size()`:** Caught in $O(1)$ at the start.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(|s1| + |s2|)$ | Single linear pass with $O(26)$ array equality comparisons. |
| **Space** | $O(1)$ | Two fixed `array<int, 26>` tables on the stack. |

> **Interview Pattern:** Fixed-Size Anagram Window (`window_size == pattern.size()`). Slide a fixed window of length `|s1|` and compare `std::array<int, 26>` frequency hashes in $O(1)$ time.
