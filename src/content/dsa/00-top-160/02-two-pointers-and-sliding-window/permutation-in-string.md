---
title: Permutation in String
order: 21
subsection: "Two Pointers & Sliding Window"
difficulty: Medium
leetcode: https://leetcode.com/problems/permutation-in-string/
tags: [dsa, cpp, faang-160, sliding-window, string]
---

# LeetCode 567 — Permutation in String

**LeetCode:** [Permutation in String](https://leetcode.com/problems/permutation-in-string/)

## Problem

Given two strings `s1` and `s2`, return `true` if `s2` contains a **permutation** of `s1`, or `false` otherwise. In other words, return `true` if one of `s1`'s permutations is a contiguous substring of `s2`.

**Example:**
```text
Input:  s1 = "ab", s2 = "eidbaooo"
Output: true
Explanation: s2 contains "ba" (indices 3..4), which is a permutation of "ab".
```

---

## Optimal Approach: Fixed-Size Sliding Window with $O(1)$ Match Counter

### 1. Core Intuition

A substring of `s2` is a permutation of `s1` **if and only if** it has exact length `m = s1.size()` and identical frequencies for all 26 lowercase letters:
1. Maintain `diff[26]` (`s2_window_count[c] - s1_count[c]`) and `matches` = number of letters `c` in `'a'..'z'` where `diff[c] == 0`.
2. Initialize `diff` over `s1[0..m-1]` and `s2[0..m-1]`; count initial `matches`. If `matches == 26`, return `true`.
3. Slide the fixed window `[i - m + 1 .. i]` across `i = m .. n - 1`:
   - Adding `s2[i]` changes `diff[in]`: if `diff[in] == 0` before increment, `--matches`; after `++diff[in]`, if `diff[in] == 0`, `++matches`.
   - Removing `s2[i - m]` changes `diff[out]`: if `diff[out] == 0` before decrement, `--matches`; after `--diff[out]`, if `diff[out] == 0`, `++matches`.
   - If `matches == 26`, return `true`.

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

        array<int, 26> diff{};
        for (int i = 0; i < m; ++i) {
            --diff[s1[i] - 'a'];
            ++diff[s2[i] - 'a'];
        }

        int matches = 0;
        for (int c = 0; c < 26; ++c) {
            if (diff[c] == 0) ++matches;
        }
        if (matches == 26) return true;

        for (int i = m; i < n; ++i) {
            int inIdx = s2[i] - 'a';
            if (diff[inIdx] == 0) --matches;
            ++diff[inIdx];
            if (diff[inIdx] == 0) ++matches;

            int outIdx = s2[i - m] - 'a';
            if (diff[outIdx] == 0) --matches;
            --diff[outIdx];
            if (diff[outIdx] == 0) ++matches;

            if (matches == 26) return true;
        }

        return false;
    }
};
```

### 3. Detailed Dry Run

**Input:** `s1 = "ab"`, `s2 = "eidbaooo"` (`m = 2, n = 8`)

- Initial window `"ei"`: `diff['a'] = -1, diff['b'] = -1, diff['e'] = +1, diff['i'] = +1` $\rightarrow$ `matches = 22`.
- Slide to `"id"` (`i = 2`): `matches = 22`.
- Slide to `"db"` (`i = 3`): `'b'` reaches `diff['b'] == 0` $\rightarrow$ `matches = 23`.
- Slide to `"ba"` (`i = 4`): `'a'` reaches `diff['a'] == 0`, `'d'` returns to `0` $\rightarrow$ `matches = 26` $\rightarrow$ returns `true`.

**Final Output:** `true`

### 4. Why This Works

Tracking `matches == 26` updates window equivalence in strict $O(1)$ per step without comparing two 26-element arrays on every slide.

### 5. Important Edge Cases & Follow-Ups

- **`s1.size() > s2.size()`:** Immediately returns `false`.
- **Follow-up — Find All Anagrams in a String (LC 438):** Identical sliding window; instead of returning `true` immediately, append `i - m + 1` to `res` whenever `matches == 26`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Initial setup takes $O(m + 26)$, followed by $n - m$ $O(1)$ window shifts. |
| **Space** | $O(1)$ | Fixed 26-element difference array. |

> **Interview Pattern:** Fixed-Length Frequency-Delta Window (`matches == 26`). Same template solves both LC 567 (Permutation in String) and LC 438 (Find All Anagrams).
