---
title: First Unique Character in a String
order: 11
subsection: Frequency Counting and Anagrams
difficulty: Easy
leetcode: https://leetcode.com/problems/first-unique-character-in-a-string/
tags: [dsa, cpp, hashing, frequency-array, string]
---

# LeetCode 387 — First Unique Character in a String

**LeetCode:** [First Unique Character in a String](https://leetcode.com/problems/first-unique-character-in-a-string/)

## Problem

Given a string `s` consisting of lowercase English letters, find the **first non-repeating character** in it and return its 0-based index. If it does not exist, return `-1`.

**Example:**
```text
Input:  s = "loveleetcode"
Output: 2
Explanation: 'l' and 'o' repeat; 'v' at index 2 is the first character with total frequency 1.
```

---

## Optimal Approach: Two-Pass Fixed 26-Slot Frequency Table

### 1. Core Intuition

Whether a character is unique depends on its **global** frequency across the entire string:
1. **Pass 1:** Count the frequency of every character in `array<int, 26> freq{}`.
2. **Pass 2:** Scan `s` from index `0` to `n - 1` and return the **first index `i`** where `freq[s[i] - 'a'] == 1`.

### 2. Optimal C++ Solution

```cpp
#include <array>
#include <string>
using namespace std;

class Solution {
public:
    int firstUniqChar(string s) {
        array<int, 26> freq{};

        for (char c : s) {
            ++freq[c - 'a'];
        }

        for (int i = 0; i < static_cast<int>(s.size()); ++i) {
            if (freq[s[i] - 'a'] == 1) {
                return i;
            }
        }

        return -1;
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "loveleetcode"`

1. **Pass 1 (`freq`):** `{c: 1, d: 1, e: 4, l: 2, o: 2, t: 1, v: 1}`.
2. **Pass 2:**
   - `i = 0` (`'l'`): `freq['l'] = 2`
   - `i = 1` (`'o'`): `freq['o'] = 2`
   - `i = 2` (`'v'`): `freq['v'] = 1` $\rightarrow$ return `2`.

### 4. Why This Works

Iterating over `s` in Pass 2 (rather than iterating over the 26 alphabet letters) preserves left-to-right positional order and guarantees the earliest index is returned in $O(n)$ time.

### 5. Important Edge Cases

- **All characters repeat:** `s = "aabb"` $\rightarrow$ Pass 2 finishes and returns `-1`.
- **Single-character string:** `s = "z"` $\rightarrow$ returns `0`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Two linear scans over `s` with $O(1)$ array lookups. |
| **Space** | $O(1)$ | Fixed 26-integer array on the stack. |

> **Interview Pattern:** Two-Pass Frequency Filter. Build global counts in Pass 1, then iterate over the original input sequence in Pass 2 to preserve positional order.
