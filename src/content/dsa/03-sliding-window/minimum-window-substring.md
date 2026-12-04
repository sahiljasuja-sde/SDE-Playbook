---
title: Minimum Window Substring
order: 13
subsection: Sliding Window
difficulty: Hard
tags: [dsa, cpp, sliding-window, string, hashing]
---

# LeetCode 76 — Minimum Window Substring

**LeetCode:** [#76 Minimum Window Substring](https://leetcode.com/problems/minimum-window-substring/) · Hard

## Problem

Given two strings `s` and `t` of lengths `m` and `n` respectively, return the **minimum window substring** of `s` such that every character in `t` (including duplicates) is included in the window. If there is no such substring, return the empty string `""`.

**Example:**
```text
Input:  s = "ADOBECODEBANC", t = "ABC"
Output: "BANC"
Explanation: The minimum window substring "BANC" includes 'A', 'B', and 'C' from string t.
```

---

## Optimal Approach: Variable Sliding Window with Deficit Counter (`required`)

### 1. Core Intuition

Instead of comparing two 128-element frequency maps on every iteration, track the **exact deficit** of characters still needed to cover `t`:
1. Populate `need[c]` with the frequency of each character in `t`, and set `required = t.size()`.
2. When expanding `right` with character `c`:
   - If `need[c] > 0` *before* decrementing, `c` satisfies one missing requirement, so decrement `required`.
   - Always decrement `need[c]` (extra surplus copies of `c` simply drive `need[c]` negative!).
3. Once `required == 0`, the window `[left, right]` covers all of `t`. Shrink `left` to tighten the window:
   - Record `[left, right]` if `right - left + 1 < bestLen`.
   - Increment `need[s[left]]`; if `need[s[left]] > 0` *after* incrementing, we just evicted an essential character (not a surplus copy), so increment `required` and exit the shrink loop.

### 2. Optimal C++ Solution

```cpp
#include <array>
#include <climits>
#include <string>
using namespace std;

class Solution {
public:
    string minWindow(string s, string t) {
        int n = static_cast<int>(s.size());
        int m = static_cast<int>(t.size());
        if (m > n) return "";

        array<int, 128> need{};
        for (char c : t) {
            ++need[static_cast<unsigned char>(c)];
        }

        int required = m;
        int left = 0;
        int bestStart = 0;
        int bestLen = INT_MAX;

        for (int right = 0; right < n; ++right) {
            unsigned char rChar = static_cast<unsigned char>(s[right]);
            if (need[rChar] > 0) {
                --required;
            }
            --need[rChar];

            // Shrink left while all characters of t remain covered
            while (required == 0) {
                if (right - left + 1 < bestLen) {
                    bestLen = right - left + 1;
                    bestStart = left;
                }

                unsigned char lChar = static_cast<unsigned char>(s[left]);
                ++need[lChar];
                if (need[lChar] > 0) {
                    ++required;
                }
                ++left;
            }
        }

        return bestLen == INT_MAX ? "" : s.substr(bestStart, bestLen);
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "ADOBECODEBANC"`, `t = "ABC"` (`m = 3`)  
**Initial `need`:** `{A: 1, B: 1, C: 1}`, `required = 3`

- **`right = 0..5` (`"ADOBEC"`):**
  - `'A'(0)`, `'B'(3)`, `'C'(5)` drop `required` from `3 -> 2 -> 1 -> 0`.
  - Surplus `'D', 'O', 'E'` have `need = -1`.
  - **Shrink (`required == 0`):** `bestLen = 6, bestStart = 0` (`"ADOBEC"`). Evict `'A'` at `left = 0` $\rightarrow$ `need['A']` becomes `1 > 0` $\rightarrow$ `required = 1, left = 1`.
- **`right = 6..10` (`"DOBECODEBA"`):**
  - `'B'(9)` drives `need['B'] = -1` (surplus); `'A'(10)` satisfies `need['A'] == 1` $\rightarrow$ `required = 0`.
  - **Shrink (`required == 0`):** evicts `'D','O','B','E'` until `left = 5` (`"CODEBA"`, `bestLen = 6`), then evicting `'C'` sets `need['C'] = 1 > 0` $\rightarrow$ `required = 1, left = 6`.
- **`right = 11..12` (`"ODEBANC"`):**
  - `'C'(12)` satisfies `need['C'] == 1` $\rightarrow$ `required = 0`.
  - **Shrink (`required == 0`):** evicts `'O','D','E'` (`left = 9`), records `"BANC"` (`bestLen = 4, bestStart = 9`), then evicts `'B'` $\rightarrow$ `required = 1, left = 10`.

**Final Output:** `"BANC"`

### 4. Why This Works

At every point, `need[c]` equals `(required count of c in t) - (actual count of c in s[left..right])`. Surplus characters automatically go negative (`need[c] < 0`), so `required == 0` holds iff `need[c] <= 0` for every ASCII character `c`—checked in $O(1)$ time without scanning the array.

### 5. Important Edge Cases

- **`t` contains duplicate characters:** `s = "AA", t = "AA"` $\rightarrow$ `need['A']` starts at `2`, drops `2 -> 1 -> 0`, and `required` hits `0` only when both `'A'`s are present.
- **No valid window:** `s = "a", t = "aa"` $\rightarrow$ `bestLen` stays `INT_MAX`, returns `""`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(|s| + |t|)$ | `t` is scanned once, and `left` and `right` each traverse `s` at most once with $O(1)$ updates. |
| **Space** | $O(1)$ | Fixed 128-element `std::array<int, 128>` for ASCII characters. |

&gt; **Interview Pattern:** Shortest-Valid Window with Deficit Counter. Track remaining missing items with a single `required` counter and allow surplus counts in `need[c]` to go negative so window validity is always an $O(1)$ check (`required == 0`).
