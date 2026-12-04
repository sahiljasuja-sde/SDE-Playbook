---
title: Minimum Window Subsequence
order: 16
subsection: Two Pointers
difficulty: Hard
tags: [dsa, cpp, two-pointers, string]
---

# LeetCode 727 — Minimum Window Subsequence

**LeetCode:** [#727 Minimum Window Subsequence](https://leetcode.com/problems/minimum-window-subsequence/) · Hard · Premium

## Problem

Given strings `s1` and `s2`, return the minimum contiguous substring `w` of `s1` such that `s2` is a **subsequence** of `w`. If there is no such window in `s1` that covers all characters in `s2`, return the empty string `""`. If there are multiple such minimum-length windows, return the one with the **leftmost** starting index.

**Example:**
```text
Input:  s1 = "abcdebdde", s2 = "bde"
Output: "bcde"
Explanation: "bcde" occurs before "bdde" of the same length 4, and "deb" is invalid because elements of s2 must appear in order.
```

---

## Optimal Approach: Forward-Match &amp; Backward-Shrink Two Pointers

### 1. Core Intuition

Unlike **Minimum Window Substring** (where character order does not matter and a frequency map suffices), here `s2` must appear **in order** as a subsequence. We use two pointers `i` (scanning `s1`) and `j` (scanning `s2`) in alternating forward/backward sweeps:
1. **Forward Match:** Advance `i` and `j` until `j == s2.size()`. Index `end = i` is the earliest right endpoint that completes `s2`.
2. **Backward Shrink:** Starting from `i = end` and `j = s2.size() - 1`, walk backward matching `s2` in reverse until `j < 0`. The resulting `start = i + 1` is the **latest possible start index** for that `end`, producing the shortest valid window ending at `end`.
3. **Resume Search:** Record `[start, end]` if its length is strictly smaller than `bestLen`, reset `j = 0`, and resume `i` from `start + 1` to look for any shorter window starting later.

### 2. Optimal C++ Solution

```cpp
#include <climits>
#include <string>
using namespace std;

class Solution {
public:
    string minWindow(string s1, string s2) {
        int n = static_cast<int>(s1.size());
        int m = static_cast<int>(s2.size());
        int bestStart = -1;
        int bestLen = INT_MAX;

        int i = 0;
        int j = 0;

        while (i < n) {
            if (s1[i] == s2[j]) {
                ++j;
                // All characters of s2 matched in order ending at i
                if (j == m) {
                    int end = i;
                    --j;

                    // Walk backward to find the tightest (latest) start index
                    while (j >= 0) {
                        if (s1[i] == s2[j]) {
                            --j;
                        }
                        --i;
                    }
                    ++i;  // i is now the latest valid start for this end

                    int len = end - i + 1;
                    if (len < bestLen) {
                        bestLen = len;
                        bestStart = i;
                    }

                    // Reset j and continue searching from start + 1
                    j = 0;
                }
            }
            ++i;
        }

        return bestStart == -1 ? "" : s1.substr(bestStart, bestLen);
    }
};
```

### 3. Detailed Dry Run

**Input:** `s1 = "abcdebdde"`, `s2 = "bde"` (`n = 9, m = 3`)  
**Initially:** `i = 0, j = 0, bestStart = -1, bestLen = INT_MAX`

- **Pass 1 (Forward Match):**
  - `i = 1 ('b' == s2[0])` $\rightarrow$ `j = 1`.
  - `i = 3 ('d' == s2[1])` $\rightarrow$ `j = 2`.
  - `i = 4 ('e' == s2[2])` $\rightarrow$ `j = 3 == m`!
- **Pass 1 (Backward Shrink from `end = 4`):**
  - `i = 4 ('e' == s2[2])` $\rightarrow$ `j = 1, i = 3`.
  - `i = 3 ('d' == s2[1])` $\rightarrow$ `j = 0, i = 2`.
  - `i = 2 ('c' != s2[0])` $\rightarrow$ `i = 1`.
  - `i = 1 ('b' == s2[0])` $\rightarrow$ `j = -1, i = 0`.
  - Adjust `++i` $\rightarrow$ `start = 1`. Window `"bcde"` has `len = 4 - 1 + 1 = 4 < INT_MAX` $\rightarrow$ `bestStart = 1, bestLen = 4`.
  - Reset `j = 0`, outer loop increments `i` to `start + 1 = 2`.
- **Pass 2 (Forward Match from `i = 2`):**
  - Matches `'b'` at `i = 5`, `'d'` at `i = 6`, `'e'` at `i = 8` (`end = 8`).
  - Backward shrink from `8` stops at `start = 5` (`"bdde"`, `len = 4`).
  - Since `4 < bestLen (4)` is `false`, we keep the leftmost `"bcde"`.

**Final Output:** `"bcde"`

### 4. Why This Works

For any fixed right endpoint `end` where `s2` completes, greedily matching `s2` from right to left picks the rightmost occurrence of each required character, which uniquely maximizes `start` and minimizes `end - start + 1`. Any shorter window must start strictly after `start`, so resuming at `start + 1` never skips an optimal solution.

### 5. Important Edge Cases

- **`s2` longer than `s1` or absent:** `bestStart` stays `-1` and returns `""`.
- **Single-character `s2`:** `s1 = "abc", s2 = "b"` $\rightarrow$ forward matches at `i = 1`, backward stops at `start = 1`, returns `"b"` of length `1`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(|s_1| \cdot |s_2|)$ | In the worst case (e.g., `s1 = "aaaa...b"`, `s2 = "ab"`), each match triggers a backward scan of length $O(|s_1|)$ at most $O(|s_2|)$ times. |
| **Space** | $O(1)$ | Operates directly with index pointers `i` and `j`. |

&gt; **Interview Pattern:** Two-Way Subsequence Windowing. When order matters (subsequence instead of anagram/multiset), scan forward to satisfy the target end, then scan backward to tighten the start.
