---
title: Smallest Subsequence of Distinct Characters
order: 34
subsection: Mixed Hashing Applications
difficulty: Medium
leetcode: https://leetcode.com/problems/smallest-subsequence-of-distinct-characters/
tags: [dsa, cpp, hashing, monotonic-stack, greedy]
---

# LeetCode 1081 — Smallest Subsequence of Distinct Characters

**LeetCode:** [Smallest Subsequence of Distinct Characters](https://leetcode.com/problems/smallest-subsequence-of-distinct-characters/)

## Problem

Given a string `s`, return the **lexicographically smallest subsequence** of `s` that contains all the distinct characters of `s` **exactly once**. *(Identical to LeetCode 316 — Remove Duplicate Letters.)*

**Example:**
```text
Input:  s = "cbacdcbc"
Output: "acdb"
Explanation: Among all subsequences containing {a, b, c, d} once each, "acdb" is lexicographically smallest.
```

---

## Optimal Approach: Monotonic Stack + Last-Occurrence Map + Visited Set

### 1. Core Intuition

Build the answer greedily from left to right using `string stk` as a monotonic increasing stack:
1. Precompute `lastIdx[26]` recording the **final index** where each character appears in `s`.
2. Maintain `inStack[26]` tracking which characters are already present in `stk`.
3. For each character `c = s[i]`:
   - If `inStack[c - 'a']` is already `true`, skip `c` (we already placed `c` at an earlier, optimal position).
   - While `!stk.empty() && stk.back() > c && lastIdx[stk.back() - 'a'] > i`: pop `stk.back()` and mark `inStack[stk.back() - 'a'] = false`, because `stk.back()` will appear **again later** after index `i`, so placing the smaller character `c` first yields a strictly smaller lexicographical string!
   - Push `c` onto `stk` and set `inStack[c - 'a'] = true`.

### 2. Optimal C++ Solution

```cpp
#include <array>
#include <string>
using namespace std;

class Solution {
public:
    string smallestSubsequence(string s) {
        int n = static_cast<int>(s.size());
        array<int, 26> lastIdx{};
        for (int i = 0; i < n; ++i) {
            lastIdx[s[i] - 'a'] = i;
        }

        array<bool, 26> inStack{};
        string stk;

        for (int i = 0; i < n; ++i) {
            char c = s[i];
            int idx = c - 'a';
            if (inStack[idx]) continue;

            while (!stk.empty() && stk.back() > c && lastIdx[stk.back() - 'a'] > i) {
                inStack[stk.back() - 'a'] = false;
                stk.pop_back();
            }

            stk.push_back(c);
            inStack[idx] = true;
        }

        return stk;
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "cbacdcbc"`  
**`lastIdx`:** `{'a': 2, 'b': 6, 'c': 7, 'd': 4}`

- `i = 0 ('c')`: `stk = "c"`.
- `i = 1 ('b')`: `'c' > 'b'` and `lastIdx['c'] = 7 > 1` $\rightarrow$ pop `'c'`, push `'b'` $\rightarrow$ `stk = "b"`.
- `i = 2 ('a')`: `'b' > 'a'` and `lastIdx['b'] = 6 > 2` $\rightarrow$ pop `'b'`, push `'a'` $\rightarrow$ `stk = "a"`.
- `i = 3 ('c')`: push `'c'` $\rightarrow$ `stk = "ac"`.
- `i = 4 ('d')`: push `'d'` $\rightarrow$ `stk = "acd"`.
- `i = 5 ('c')`: `inStack['c'] == true` $\rightarrow$ skip.
- `i = 6 ('b')`: `'d' > 'b'`, **but** `lastIdx['d'] = 4 < 6` (no more `'d'`s left!) $\rightarrow$ cannot pop `'d'`, push `'b'` $\rightarrow$ `stk = "acdb"`.
- `i = 7 ('c')`: `inStack['c'] == true` $\rightarrow$ skip.

**Final Output:** `"acdb"`

### 4. Why This Works

Every character is pushed onto `stk` at most once and popped at most once, while `lastIdx[top] > i` guarantees we never discard the final remaining copy of any required character.

### 5. Important Edge Cases

- **All identical characters (`"aaaa"`):** `inStack['a']` skips indices `1..3`, returning `"a"`.
- **Strictly decreasing string (`"dcba"`):** `lastIdx` equals each character's own index, so nothing pops and `"dcba"` is preserved.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single pass over `s`; each character enters and exits `stk` at most once. |
| **Space** | $O(1)$ | Fixed 26-element arrays (`lastIdx`, `inStack`) and output string of length $\le 26$. |

> **Interview Pattern:** Constrained Monotonic Stack (`Last-Occurrence + Visited Set`). Pop larger stack tops **only** while `lastIdx[top] > i` proves the discarded item can be recovered later.
