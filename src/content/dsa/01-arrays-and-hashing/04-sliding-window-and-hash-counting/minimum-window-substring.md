---
title: Minimum Window Substring
order: 38
subsection: Sliding Window and Hash Counting
difficulty: Hard
leetcode: https://leetcode.com/problems/minimum-window-substring/
tags: [dsa, cpp, hashing, sliding-window, frequency-array]
---

# LeetCode 76 — Minimum Window Substring

**LeetCode:** [Minimum Window Substring](https://leetcode.com/problems/minimum-window-substring/)

## Problem

Given two strings `s` and `t` of lengths `m` and `n`, return the **minimum window substring** of `s` such that every character in `t` (including duplicates) is included in the window. If there is no such substring, return `""`.

**Example:**
```text
Input:  s = "ADOBECODEBANC", t = "ABC"
Output: "BANC"
Explanation: "BANC" is the shortest substring containing 'A', 'B', and 'C'.
```

---

## Optimal Approach: Expand-and-Contract Sliding Window with `need[128]` Deficit Counter

### 1. Core Intuition

Track character deficits in `array<int, 128> need{}`:
1. For each character `c` in `t`, increment `need[c]` (counting `required` distinct characters that have `need[c] > 0`).
2. **Expand `right`:** Decrement `need[s[right]]`. Whenever `need[s[right]]` drops from `1` to `0`, one required character has reached its full quota—increment `++formed`.
3. **Contract `left` while `formed == required`:**
   - Record `(minLen, minStart)` if `right - left + 1 < minLen`.
   - Restore `++need[s[left]]`. If `need[s[left]]` rises from `0` to `1`, the window is now short of `s[left]`—decrement `--formed`.
   - Advance `++left`.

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
            if (need[c]++ == 0) {
                ++required;
            }
        }

        int formed = 0;
        int left = 0;
        int minLen = INT_MAX;
        int minStart = 0;

        for (int right = 0; right < static_cast<int>(s.size()); ++right) {
            unsigned char rChar = static_cast<unsigned char>(s[right]);
            if (--need[rChar] == 0) {
                ++formed;
            }

            while (formed == required) {
                if (right - left + 1 < minLen) {
                    minLen = right - left + 1;
                    minStart = left;
                }

                unsigned char lChar = static_cast<unsigned char>(s[left]);
                if (++need[lChar] > 0) {
                    --formed;
                }
                ++left;
            }
        }

        return minLen == INT_MAX ? "" : s.substr(minStart, minLen);
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "ADOBECODEBANC"`, `t = "ABC"`  
**Initial:** `need['A']=1, need['B']=1, need['C']=1`, `required = 3`

- **Expand `right` to `5` (`"ADOBEC"`):** `'A', 'B', 'C'` all hit `need == 0` $\rightarrow$ `formed = 3 == required`.
  - Contract `left = 0` (`'A'`): `minLen = 6, minStart = 0`, `need['A'] = 1 > 0` $\rightarrow$ `formed = 2`, `left = 1`.
- **Expand `right` to `10` (`"DOBECODEBA"`):** `'A'` hits `0` $\rightarrow$ `formed = 3`.
  - Contract `left` from `1` up to `5` (`'C'`): at `left = 5`, `minLen = 6`, `need['C'] = 1` $\rightarrow$ `formed = 2`, `left = 6`.
- **Expand `right` to `12` (`"ODEBANC"`):** `'C'` hits `0` $\rightarrow$ `formed = 3`.
  - Contract `left` from `6` to `9` (`"BANC"`): `minLen = 4, minStart = 9`; popping `'B'` drops `formed = 2`.

**Final Output:** `"BANC"`

### 4. Why This Works

Using a single signed `need[128]` array (where negative values denote surplus copies inside the window and `0` denotes exact satisfaction) avoids scanning a 128-element table on every window step.

### 5. Important Edge Cases

- **Duplicate characters in `t` (`t = "AA"`):** `required = 1`, and `formed` increments only when `need['A']` drops all the way from `2 -> 1 -> 0`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(|s| + |t|)$ | `left` and `right` each advance monotonically at most `|s|` times. |
| **Space** | $O(1)$ | Fixed 128-integer ASCII array (`need`). |

> **Interview Pattern:** Minimum Cover Window (`required` vs `formed` Deficit Table). Expand `right` until `formed == required`, then shrink `left` greedily while maintaining validity to capture the shortest valid window.
