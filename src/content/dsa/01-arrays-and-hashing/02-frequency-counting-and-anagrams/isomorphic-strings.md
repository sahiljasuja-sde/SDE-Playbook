---
title: Isomorphic Strings
order: 23
subsection: Frequency Counting and Anagrams
difficulty: Easy
leetcode: https://leetcode.com/problems/isomorphic-strings/
tags: [dsa, cpp, hashing, bijection, string]
---

# LeetCode 205 — Isomorphic Strings

**LeetCode:** [Isomorphic Strings](https://leetcode.com/problems/isomorphic-strings/)

## Problem

Given two strings `s` and `t`, determine if they are **isomorphic**. Two strings `s` and `t` are isomorphic if the characters in `s` can be replaced to get `t` under a **one-to-one (bijective)** character mapping while preserving character order. No two characters may map to the same character, though a character may map to itself.

**Example:**
```text
Input:  s = "egg", t = "add"
Output: true
Explanation: 'e' <-> 'a' and 'g' <-> 'd' form a valid bijection.
```

---

## Optimal Approach: Dual 256-Slot Bijection Tables (`mapST` & `mapTS`)

### 1. Core Intuition

A single map `s[i] -> t[i]` is **insufficient** because two distinct characters in `s` could map to the same character in `t` (for example, `s = "ab", t = "aa"` violates injectivity).

Maintain **two** direct-addressed ASCII lookup tables `mapST[256]` and `mapTS[256]` initialized to `-1`:
- At index `i`, let `c1 = s[i]` and `c2 = t[i]`.
- If `mapST[c1]` is already assigned and `mapST[c1] != c2`, or `mapTS[c2]` is already assigned and `mapTS[c2] != c1`, return `false`.
- Otherwise, bind both directions: `mapST[c1] = c2` and `mapTS[c2] = c1`.

### 2. Optimal C++ Solution

```cpp
#include <array>
#include <string>
using namespace std;

class Solution {
public:
    bool isIsomorphic(string s, string t) {
        if (s.size() != t.size()) return false;

        array<int, 256> mapST;
        array<int, 256> mapTS;
        mapST.fill(-1);
        mapTS.fill(-1);

        for (size_t i = 0; i < s.size(); ++i) {
            unsigned char c1 = static_cast<unsigned char>(s[i]);
            unsigned char c2 = static_cast<unsigned char>(t[i]);

            if ((mapST[c1] != -1 && mapST[c1] != c2) ||
                (mapTS[c2] != -1 && mapTS[c2] != c1)) {
                return false;
            }

            mapST[c1] = c2;
            mapTS[c2] = c1;
        }

        return true;
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "foo"`, `t = "bar"`

- **`i = 0` (`'f'` vs `'b'`):** unassigned $\rightarrow$ `mapST['f'] = 'b'`, `mapTS['b'] = 'f'`.
- **`i = 1` (`'o'` vs `'a'`):** unassigned $\rightarrow$ `mapST['o'] = 'a'`, `mapTS['a'] = 'o'`.
- **`i = 2` (`'o'` vs `'r'`):** `mapST['o']` is `'a' != 'r'` $\rightarrow$ return `false`.

### 4. Why This Works

Enforcing consistency in both `mapST` (well-defined function) and `mapTS` (injective function) guarantees a strict bijection between the characters of `s` and `t`.

### 5. Important Edge Cases

- **Many-to-one violation (`s = "ab", t = "aa"`):** Caught at `i = 1` because `mapTS['a']` is already `'a' != 'b'`.
- **Full ASCII inputs (digits, punctuation, spaces):** `unsigned char` indexing into size-256 arrays avoids negative-index UB on extended ASCII.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single pass over both strings with $O(1)$ direct array lookups. |
| **Space** | $O(1)$ | Two fixed 256-integer stack arrays. |

> **Interview Pattern:** Two-Way Bijection Verification. Whenever a mapping between two domains must be one-to-one (bijective), always maintain **both** forward (`A -> B`) and reverse (`B -> A`) lookup tables.
