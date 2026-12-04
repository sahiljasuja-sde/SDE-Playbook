---
title: Find All Anagrams in a String
order: 27
subsection: Sliding Window and Hash Counting
difficulty: Medium
leetcode: https://leetcode.com/problems/find-all-anagrams-in-a-string/
tags: [dsa, cpp, hashing, frequency-array, sliding-window]
---

# LeetCode 438 — Find All Anagrams in a String

**LeetCode:** [Find All Anagrams in a String](https://leetcode.com/problems/find-all-anagrams-in-a-string/)

## Problem

Given two strings `s` and `p`, return an array of all the 0-based start indices of `p`'s **anagrams** in `s`. You may return the answer in any order.

**Example:**
```text
Input:  s = "cbaebabacd", p = "abc"
Output: {0, 6}
Explanation: Substring "cba" at index 0 and "bac" at index 6 both share the exact character frequency hash of "abc".
```

---

## Optimal Approach: Rolling 26-Slot Frequency Hash Signature

### 1. Core Intuition

A 26-element integer vector `array<int, 26>` acts as a **collision-free frequency hash** for lowercase strings. Rather than recomputing the hash of every `m`-length substring of `s` from scratch in $O(m)$, update the rolling frequency signature in $O(1)$ per step:
1. Build `hashP` from `p[0..m-1]` and `hashS` from `s[0..m-1]`.
2. If `hashS == hashP`, record start index `0`.
3. For `i = m .. n - 1`, increment `hashS[s[i] - 'a']` and decrement `hashS[s[i - m] - 'a']`. Whenever `hashS == hashP`, push `i - m + 1`.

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

        array<int, 26> hashP{};
        array<int, 26> hashS{};

        for (int i = 0; i < m; ++i) {
            ++hashP[p[i] - 'a'];
            ++hashS[s[i] - 'a'];
        }

        vector<int> indices;
        if (hashS == hashP) {
            indices.push_back(0);
        }

        for (int i = m; i < n; ++i) {
            ++hashS[s[i] - 'a'];
            --hashS[s[i - m] - 'a'];

            if (hashS == hashP) {
                indices.push_back(i - m + 1);
            }
        }

        return indices;
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "cbaebabacd"`, `p = "abc"` (`n = 10, m = 3`)

- **Initial Window (`0..2`, `"cba"`):** `hashS == hashP` (`{a:1, b:1, c:1}`) $\rightarrow$ `indices = {0}`.
- **`i = 3..7` (`"bae"`, `"aeb"`, `"eba"`, `"bab"`, `"aba"`):** `hashS != hashP`.
- **`i = 8` (`"bac"`):** add `'c'`, remove `'a'` $\rightarrow$ `hashS == hashP` $\rightarrow$ push `8 - 3 + 1 = 6` (`indices = {0, 6}`).
- **`i = 9` (`"acd"`):** `hashS != hashP`.

**Final Output:** `{0, 6}`

### 4. Why This Works

Two strings are anagrams iff their 26-letter frequency vectors are component-wise equal, and `std::array<int, 26>::operator==` verifies equality in at most 26 integer comparisons.

### 5. Important Edge Cases

- **`p.size() > s.size()`:** Handled immediately at the top, returning `{}`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(|s| + |p|)$ | Single pass over `p` and `s` with $O(26)$ vector equality checks. |
| **Space** | $O(1)$ | Fixed `array<int, 26>` tables excluding output `indices`. |

> **Interview Pattern:** Rolling Frequency Vector Hash. Comparing `std::array<int, 26>` tables gives an exact, collision-free multiset hash for fixed-length substrings.
