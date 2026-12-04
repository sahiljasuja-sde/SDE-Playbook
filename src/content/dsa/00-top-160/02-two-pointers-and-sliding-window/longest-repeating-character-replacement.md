---
title: Longest Repeating Character Replacement
order: 20
subsection: "Two Pointers & Sliding Window"
difficulty: Medium
leetcode: https://leetcode.com/problems/longest-repeating-character-replacement/
tags: [dsa, cpp, faang-160, sliding-window, string]
---

# LeetCode 424 — Longest Repeating Character Replacement

**LeetCode:** [Longest Repeating Character Replacement](https://leetcode.com/problems/longest-repeating-character-replacement/)

## Problem

You are given a string `s` consisting of uppercase English letters and an integer `k`. You can choose any character of the string and change it to any other uppercase English character at most `k` times. Return the length of the **longest substring containing the same letter** you can get after performing at most `k` operations.

**Example:**
```text
Input:  s = "AABABBA", k = 1
Output: 4
Explanation: Replace the one 'A' in "AABABBA" at index 3 with 'B' to obtain "BBBB" of length 4.
```

---

## Optimal Approach: Sliding Window with Monotonic `maxFreq` Invariant

### 1. Core Intuition

To turn a window `s[l..r]` of length `len = r - l + 1` into a single repeating character with the fewest edits, keep its most frequent character (count `maxFreq`) and replace all other `len - maxFreq` characters. Thus a window is valid **if and only if**:
$$(r - l + 1) - \text{maxFreq} \le k$$

**Key Optimization:** When `(r - l + 1) - maxFreq > k`, shrink `l` by one step (`--freq[s[l] - 'A']`, `++l`) **without recomputing `maxFreq` downward**. Because we only care about discovering a window *strictly longer* than our best window so far, a stale `maxFreq` never produces a false positive—only a higher `maxFreq` can unlock a wider valid window!

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <array>
#include <string>
using namespace std;

class Solution {
public:
    int characterReplacement(string s, int k) {
        array<int, 26> freq{};
        int l = 0;
        int maxFreq = 0;
        int maxLen = 0;

        for (int r = 0; r < static_cast<int>(s.size()); ++r) {
            maxFreq = max(maxFreq, ++freq[s[r] - 'A']);

            if ((r - l + 1) - maxFreq > k) {
                --freq[s[l] - 'A'];
                ++l;
            }

            maxLen = max(maxLen, r - l + 1);
        }

        return maxLen;
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "AABABBA"`, `k = 1`

- `r = 0..2` (`"AAB"`): `maxFreq = 2`, `len = 3`, `3 - 2 = 1 <= 1` $\rightarrow$ `maxLen = 3`.
- `r = 3` (`"AABA"`): `maxFreq = 3`, `len = 4`, `4 - 3 = 1 <= 1` $\rightarrow$ `maxLen = 4`.
- `r = 4` (`"AABAB"`): `maxFreq = 3`, `len = 5`, `5 - 3 = 2 > 1` $\rightarrow$ shrink `l` to `1` (`"ABAB"`, `len = 4`).
- `r = 5` (`"ABABB"`): `maxFreq = 3`, `len = 5`, `5 - 3 = 2 > 1` $\rightarrow$ shrink `l` to `2` (`"BABB"`, `len = 4`).
- `r = 6` (`"BABBA"`): `maxFreq = 3`, `len = 5`, `5 - 3 = 2 > 1` $\rightarrow$ shrink `l` to `3` (`"ABBA"`, `len = 4`).

**Final Output:** `4`

### 4. Why This Works

Replacing `while` with `if` keeps the window width monotonically non-decreasing (`maxLen` grows only when `maxFreq` grows), eliminating the $O(26)$ rescan on every left shift.

### 5. Important Edge Cases & Follow-Ups

- **`k == 0` (`s = "AAABBC", k = 0`):** Reduces cleanly to finding the longest contiguous run of identical characters (`3`).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single pass over `s` with $O(1)$ operations per character (no 26-bucket rescan). |
| **Space** | $O(1)$ | Fixed 26-element frequency array. |

> **Interview Pattern:** Non-Shrinking Max-Frequency Window (`if (len - maxFreq > k) --freq[s[l++]];`). Never recompute `maxFreq` on contraction when maximizing window length.
