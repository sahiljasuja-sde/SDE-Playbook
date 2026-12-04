---
title: Repeated Substring Pattern
order: 54
subsection: Rolling Hash and String Matching
difficulty: Easy
leetcode: https://leetcode.com/problems/repeated-substring-pattern/
tags: [dsa, cpp, hashing, string, pattern-matching]
---

# LeetCode 459 — Repeated Substring Pattern

**LeetCode:** [Repeated Substring Pattern](https://leetcode.com/problems/repeated-substring-pattern/)

## Problem

Given a string `s`, check if it can be constructed by taking a substring of it and appending multiple copies of the substring together (`k >= 2` copies).

**Example:**
```text
Input:  s = "abab"
Output: true
Explanation: "abab" is the substring "ab" repeated twice.
```

---

## Optimal Approach: Cyclic Rotation String-Doubling Check (`(s + s).find(s, 1) < n`)

### 1. Core Intuition

Suppose `s` consists of `k >= 2` copies of a block `P` (`s = P + P + ... + P`). Concatenating `s + s` yields `2k` copies of `P`. Dropping the first character (starting search at index `1`) still leaves `2k - 2 >= k` intact consecutive copies of `P` inside `(s + s)[1 .. 2n - 2]`, so `s` **must** reappear strictly before index `n`!

Conversely, if `s` reappears inside `s + s` at some shift `1 <= d < n`, then `s` is invariant under a cyclic shift of `d`, proving `s` has period `gcd(n, d) <= n / 2`.

### 2. Optimal C++ Solution

```cpp
#include <string>
using namespace std;

class Solution {
public:
    bool repeatedSubstringPattern(string s) {
        string doubled = s + s;
        return doubled.find(s, 1) < s.size();
    }
};
```

### 3. Detailed Dry Run

- **Input `s = "abab"` (`n = 4`):**
  - `doubled = "abababab"`.
  - `doubled.find("abab", 1)` matches at index `2 < 4` $\rightarrow$ returns `true`.
- **Input `s = "aba"` (`n = 3`):**
  - `doubled = "abaaba"`.
  - `doubled.find("aba", 1)` matches only at the trivial second copy at index `3` (`3 < 3` is `false`) $\rightarrow$ returns `false`.

### 4. Why This Works

Searching starting at offset `1` skips the trivial match at index `0`, while `< s.size()` rejects the trivial match at index `n`—so any match in `[1, n - 1]` proves a non-trivial period divides `n`.

### 5. Important Edge Cases

- **Single-character string (`"a"`):** `doubled = "aa"`, `find("a", 1)` returns `1 < 1` (`false`), properly requiring at least 2 copies.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Linear-time substring search (or KMP/Rabin-Karp) over length `2n`. |
| **Space** | $O(n)$ | Temporary string `doubled` of length `2n`. |

> **Interview Pattern:** String Doubling Periodicity (`(s + s).find(s, 1) < s.size()`). A string is periodic iff it appears as a non-trivial cyclic rotation of itself inside `s + s`.
