---
title: Shortest Palindrome
order: 57
subsection: Rolling Hash and String Matching
difficulty: Hard
leetcode: https://leetcode.com/problems/shortest-palindrome/
tags: [dsa, cpp, hashing, rolling-hash, palindrome, string]
---

# LeetCode 214 — Shortest Palindrome

**LeetCode:** [Shortest Palindrome](https://leetcode.com/problems/shortest-palindrome/)

## Problem

You are given a string `s`. You can convert `s` to a palindrome by **adding characters in front of it**. Return the **shortest palindrome** you can find by performing this transformation.

**Example:**
```text
Input:  s = "aacecaaa"
Output: "aaacecaaa"
Explanation: Longest palindrome prefix is "aacecaa" (length 7); reverse the remaining suffix "a" and prepend it.
```

---

## Optimal Approach: Single-Pass Forward vs. Reverse Polynomial Rolling Hash

### 1. Core Intuition

Prepending the minimum number of characters to `s` is equivalent to finding the **longest palindromic prefix** `s[0 .. bestEnd]`, reversing the remaining suffix `s[bestEnd + 1 .. n - 1]`, and prepending it to `s`.

Compute two hashes simultaneously as `i` advances from `0` to `n - 1`:
- **Forward Hash (`fwd`):** appends `s[i]` at the **lowest** power (`fwd = (fwd * BASE + val) % MOD`).
- **Reverse Hash (`rev`):** prepends `s[i]` at the **highest** power (`rev = (rev + val * powBase) % MOD`).

Whenever `fwd == rev`, `s[0..i]` reads identically forward and backward—record `bestEnd = i`!

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <cstdint>
#include <string>
using namespace std;

class Solution {
public:
    string shortestPalindrome(string s) {
        int n = static_cast<int>(s.size());
        if (n <= 1) return s;

        constexpr uint64_t BASE = 131;
        constexpr uint64_t MOD = 1000000007ULL;

        uint64_t fwd = 0;
        uint64_t rev = 0;
        uint64_t powBase = 1;
        int bestEnd = 0;

        for (int i = 0; i < n; ++i) {
            uint64_t val = static_cast<uint64_t>(s[i] - 'a' + 1);
            fwd = (fwd * BASE + val) % MOD;
            rev = (rev + val * powBase) % MOD;
            powBase = (powBase * BASE) % MOD;

            if (fwd == rev) {
                bestEnd = i;
            }
        }

        string suffix = s.substr(bestEnd + 1);
        reverse(suffix.begin(), suffix.end());
        return suffix + s;
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "abcd"` (`BASE = 131`)

- `i = 0 ('a')`: `fwd = 1`, `rev = 1` $\rightarrow$ `fwd == rev` $\rightarrow$ `bestEnd = 0`.
- `i = 1 ('b')`: `fwd = 1*131 + 2 = 133`, `rev = 1 + 2*131 = 263` (`!=`).
- `i = 2 ('c')`: `fwd != rev`.
- `i = 3 ('d')`: `fwd != rev`.
- `suffix = s.substr(1) = "bcd"` $\rightarrow$ reversed `"dcb"` + `"abcd"` = `"dcbabcd"`.

### 4. Why This Works

`fwd` evaluates $\sum_{k=0}^{i} v_k B^{i-k}$ while `rev` evaluates $\sum_{k=0}^{i} v_k B^k$, testing whether every prefix `s[0..i]` is a palindrome in $O(1)$ per character and $O(1)$ extra space (without allocating `s + "#" + reverse(s)` as in KMP).

### 5. Important Edge Cases

- **Already a palindrome (`"racecar"`):** `bestEnd` reaches `n - 1`, `suffix = ""`, returns `"racecar"`.
- **Empty string (`""`):** Guarded at the top, returns `""`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass computing forward and reverse rolling hashes. |
| **Space** | $O(1)$ | Auxiliary hash variables (excluding the returned string). |

> **Interview Pattern:** Dual-Direction Prefix Hash (`fwd = fwd * B + v` vs `rev = rev + v * B^i`). Detects all palindromic prefixes of a string in a single $O(n)$ pass with $O(1)$ memory.
