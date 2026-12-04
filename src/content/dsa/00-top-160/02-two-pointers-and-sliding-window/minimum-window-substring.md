---
title: Minimum Window Substring
order: 22
subsection: "Two Pointers & Sliding Window"
difficulty: Hard
leetcode: https://leetcode.com/problems/minimum-window-substring/
tags: [dsa, cpp, faang-160, sliding-window, hash-map, string]
---

# LeetCode 76 — Minimum Window Substring

**LeetCode:** [Minimum Window Substring](https://leetcode.com/problems/minimum-window-substring/)

## Problem

Given two strings `s` and `t` of lengths $m$ and $n$, return the **minimum window substring** of `s` such that every character in `t` (including duplicates) is included in the window. If there is no such substring, return the empty string `""`.

**Example:**
```text
Input:  s = "ADOBECODEBANC", t = "ABC"
Output: "BANC"
Explanation: "BANC" is the shortest contiguous substring containing 'A', 'B', and 'C'.
```

---

## Optimal Approach: Two-Phase Sliding Window with Deficiency Counter

### 1. Core Intuition

Use a 128-entry ASCII deficiency array `need[128]` (`> 0` means still needed, `<= 0` means satisfied or surplus) and count `required` = number of distinct characters in `t`:
1. Populate `need[c]` for every char `c` in `t`, incrementing `required` each time `need[c]` transitions `0 -> 1`.
2. **Expand `r`:** Decrement `--need[s[r]]`. When `need[s[r]] == 0`, that character's exact multiplicity requirement just became satisfied $\rightarrow$ increment `++formed`.
3. **Contract `l` while `formed == required`:**
   - Update `bestLen` and `bestStart` if `r - l + 1 < bestLen`.
   - Increment `++need[s[l]]`; if `need[s[l]] > 0`, dropping `s[l]` broke satisfaction $\rightarrow$ decrement `--formed`.
   - Advance `++l`.

### 2. Optimal C++ Solution

```cpp
#include <array>
#include <climits>
#include <string>
using namespace std;

class Solution {
public:
    string minWindow(string s, string t) {
        if (t.empty() || s.size() < t.size()) return "";

        array<int, 128> need{};
        int required = 0;
        for (unsigned char c : t) {
            if (need[c] == 0) ++required;
            ++need[c];
        }

        int formed = 0;
        int l = 0;
        int bestLen = INT_MAX;
        int bestStart = 0;

        for (int r = 0; r < static_cast<int>(s.size()); ++r) {
            unsigned char inChar = static_cast<unsigned char>(s[r]);
            if (--need[inChar] == 0) {
                ++formed;
            }

            while (formed == required) {
                if (r - l + 1 < bestLen) {
                    bestLen = r - l + 1;
                    bestStart = l;
                }

                unsigned char outChar = static_cast<unsigned char>(s[l]);
                if (++need[outChar] > 0) {
                    --formed;
                }
                ++l;
            }
        }

        return (bestLen == INT_MAX) ? "" : s.substr(bestStart, bestLen);
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "ADOBECODEBANC"`, `t = "ABC"` (`required = 3`)

- Expand `r = 0..5` (`"ADOBEC"`): `'A'`, `'B'`, `'C'` reach `need == 0` $\rightarrow$ `formed = 3` $\rightarrow$ `bestLen = 6` (`"ADOBEC"`). Shrink `l` to `1` (`'A'` drops out, `formed = 2`).
- Expand `r = 6..10` (`"DOBECODEBA"`): `'A'` satisfied again at `r = 10` $\rightarrow$ `formed = 3`, shrink `l` to `6` (`"CODEBA"`, `bestLen = 6`), then `l = 7` (`formed = 2`).
- Expand `r = 11..12` (`"ODEBANC"`): `'C'` satisfied at `r = 12` $\rightarrow$ `formed = 3`, shrink `l` up to `9` (`"BANC"`, `bestLen = 4`, `bestStart = 9`), then `l = 10` (`formed = 2`).

**Final Output:** `"BANC"`

### 4. Why This Works

Irrelevant characters not in `t` start at `need[c] = 0`, drop negative on expansion (`-1, -2, ...`), and never reach `0` on expansion or `> 0` on contraction—so `formed` tracks `t`'s requirements with zero special cases.

### 5. Important Edge Cases & Follow-Ups

- **Duplicate characters in `t` (`s = "AA", t = "AA"`):** `required = 1` (`'A'` with `need['A'] = 2`), so `formed` reaches `1` only after both `'A'`s enter the window, returning `"AA"`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(|s| + |t|)$ | Each pointer `r` and `l` traverses `s` at most once after scanning `t`. |
| **Space** | $O(1)$ | Fixed 128-entry ASCII array (`O(|\Sigma|)`). |

> **Interview Pattern:** Deficiency-Table Expand/Contract Window (`--need[in] == 0` / `++need[out] > 0`). Canonical template for substring containment with duplicate multiplicities.
