---
title: Palindrome Permutation
order: 28
subsection: Frequency Counting and Anagrams
difficulty: Easy
leetcode: https://leetcode.com/problems/palindrome-permutation/
tags: [dsa, cpp, hashing, parity, bitmask]
---

# LeetCode 266 — Palindrome Permutation

**LeetCode:** [Palindrome Permutation](https://leetcode.com/problems/palindrome-permutation/)

## Problem

Given a string `s`, return `true` if a permutation of the string could form a **palindrome**, and `false` otherwise.

**Example:**
```text
Input:  s = "carerac"
Output: true
Explanation: "carerac" can be rearranged into "racecar" (only 'e' has an odd frequency).
```

---

## Optimal Approach: Odd-Frequency Parity Bitmask (`bitset<26>`)

### 1. Core Intuition

In any palindrome, every character on the left half mirrors an identical character on the right half, with at most **one single center character** allowed when the string length is odd. Therefore, a string can be permuted into a palindrome **if and only if at most one character has an odd frequency**.

Instead of storing full integer counts, track only the **parity (`even` vs `odd`)** of each letter using a 26-bit `std::bitset<26>`:
- Flip bit `c - 'a'` each time character `c` appears (`oddMask.flip(c - 'a')`).
- At the end, `oddMask.count()` equals the exact number of characters with odd multiplicity—return `oddMask.count() <= 1`.

### 2. Optimal C++ Solution

```cpp
#include <bitset>
#include <string>
using namespace std;

class Solution {
public:
    bool canPermutePalindrome(string s) {
        bitset<26> oddMask;

        for (char c : s) {
            oddMask.flip(c - 'a');
        }

        return oddMask.count() <= 1;
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "carerac"`

- `'c'`: `oddMask` sets `'c'` (`count = 1`)
- `'a'`: `oddMask` sets `'a'` (`count = 2`)
- `'r'`: `oddMask` sets `'r'` (`count = 3`)
- `'e'`: `oddMask` sets `'e'` (`count = 4`)
- `'r'`: `oddMask` clears `'r'` (`count = 3`)
- `'a'`: `oddMask` clears `'a'` (`count = 2`)
- `'c'`: `oddMask` clears `'c'` (`count = 1`, only `'e'` set)
- **`oddMask.count() <= 1` (`1 <= 1`):** returns `true`.

### 4. Why This Works

Toggling a bit on every occurrence computes `count(c) % 2` in $O(1)$ bitwise time and uses just a single 32-bit machine word (`bitset<26>`).

### 5. Important Edge Cases

- **Even-length palindrome (`"aabb"`):** Every bit toggles twice back to `0`, `oddMask.count() == 0 <= 1`, returns `true`.
- **Single-character string (`"x"`):** `oddMask.count() == 1 <= 1`, returns `true`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass with $O(1)$ bit flip per character. |
| **Space** | $O(1)$ | Single 26-bit `std::bitset<26>` (4 bytes). |

> **Interview Pattern:** Parity Bitmask (`bitset<26>`). Whenever a problem depends only on whether frequencies are **even or odd** (palindrome permutations, XOR subarrays), toggle bits instead of maintaining full frequency counters.
