---
title: Valid Anagram
order: 7
subsection: Frequency Counting and Anagrams
difficulty: Easy
leetcode: https://leetcode.com/problems/valid-anagram/
tags: [dsa, cpp, hashing, frequency-array, string]
---

# LeetCode 242 — Valid Anagram

**LeetCode:** [Valid Anagram](https://leetcode.com/problems/valid-anagram/)

## Problem

Given two strings `s` and `t`, return `true` if `t` is an **anagram** of `s`, and `false` otherwise. An anagram uses all the original characters of `s` with the exact same multiplicities.

**Example:**
```text
Input:  s = "anagram", t = "nagaram"
Output: true
Explanation: Both strings contain {a: 3, g: 1, m: 1, n: 1, r: 1}.
```

---

## Optimal Approach: Fixed 26-Slot Frequency Balance Array

### 1. Core Intuition

Two strings of equal length are anagrams if and only if every character has zero net frequency difference between `s` and `t`:
1. If `s.size() != t.size()`, return `false` immediately.
2. Allocate a stack-based `array<int, 26> freq{}` initialized to zero.
3. In one pass over `i = 0 .. n - 1`, increment `freq[s[i] - 'a']` and decrement `freq[t[i] - 'a']`.
4. Verify that every entry in `freq` equals `0`.

### 2. Optimal C++ Solution

```cpp
#include <array>
#include <string>
using namespace std;

class Solution {
public:
    bool isAnagram(string s, string t) {
        if (s.size() != t.size()) return false;

        array<int, 26> freq{};
        for (size_t i = 0; i < s.size(); ++i) {
            ++freq[s[i] - 'a'];
            --freq[t[i] - 'a'];
        }

        for (int count : freq) {
            if (count != 0) return false;
        }

        return true;
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "rat"`, `t = "car"` (`size == 3`)

- **`i = 0` (`'r'` vs `'c'`):** `freq['r'] = +1`, `freq['c'] = -1`.
- **`i = 1` (`'a'` vs `'a'`):** `freq['a'] = +1 - 1 = 0`.
- **`i = 2` (`'t'` vs `'r'`):** `freq['t'] = +1`, `freq['r'] = 0`.
- **Balance check:** `freq['c'] = -1 != 0` $\rightarrow$ return `false`.

### 4. Why This Works

Replacing `unordered_map<char, int>` with `std::array<int, 26>` eliminates heap allocation and hash computation while guaranteeing $O(1)$ space.

### 5. Important Edge Cases

- **Different string lengths:** Caught in $O(1)$ before inspecting any characters.
- **Unicode / arbitrary character follow-up:** Replace `array<int, 26>` with `unordered_map<char32_t, int>` after UTF-8 decoding.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass over `s` and `t` followed by a fixed 26-element scan. |
| **Space** | $O(1)$ | Constant 26-integer stack array. |

> **Interview Pattern:** Direct-Addressed Alphabet Table (`array<int, 26>`). Whenever input is constrained to lowercase English letters `'a'..'z'`, prefer `array<int, 26>` over `unordered_map<char, int>`.
