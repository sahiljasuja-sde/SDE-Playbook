---
title: Longest Repeating Character Replacement
order: 11
subsection: Sliding Window
difficulty: Medium
tags: [dsa, cpp, sliding-window, string, hashing]
---

# LeetCode 424 — Longest Repeating Character Replacement

**LeetCode:** [#424 Longest Repeating Character Replacement](https://leetcode.com/problems/longest-repeating-character-replacement/) · Medium

## Problem

You are given a string `s` and an integer `k`. You can choose any character of the string and change it to any other uppercase English character at most `k` times. Return the length of the longest substring containing the same letter you can get after performing the above operations.

**Example:**
```text
Input:  s = "AABABBA", k = 1
Output: 4
Explanation: Replace the one 'A' in the middle with 'B' and form "AABBBBA". The substring "BBBB" has length 4.
```

---

## Optimal Approach: Variable Sliding Window with Historical Max Frequency

### 1. Core Intuition

For any substring `s[left..right]` of length `windowLen = right - left + 1`, the minimum number of replacements needed to make all characters identical is achieved by keeping the **most frequent character** in that window and replacing all others:
$$\text{replacementsNeeded} = (right - left + 1) - \max_{c} \text{freq}[c]$$

The window is valid iff:
$$(right - left + 1) - maxFreq \le k$$

**Key optimization:** When shrinking `left`, we do **not** need to recompute `maxFreq` across all 26 letters. Why? Because `maxLen` only grows when `windowLen` exceeds its previous best—which requires a strictly larger `maxFreq` (`newMaxFreq > bestMaxFreq`). Keeping `maxFreq` as the historical peak never overestimates `maxLen` and keeps every iteration strictly $O(1)$.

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
        int left = 0;
        int maxFreq = 0;
        int maxLen = 0;

        for (int right = 0; right < static_cast<int>(s.size()); ++right) {
            int idx = s[right] - 'A';
            ++freq[idx];
            maxFreq = max(maxFreq, freq[idx]);

            // If non-dominant characters exceed budget k, slide left forward
            while ((right - left + 1) - maxFreq > k) {
                --freq[s[left] - 'A'];
                ++left;
            }

            maxLen = max(maxLen, right - left + 1);
        }

        return maxLen;
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "AABABBA"`, `k = 1`  
**Initially:** `left = 0, maxFreq = 0, maxLen = 0`

- **`right = 0` (`'A'`):** `freq[A] = 1, maxFreq = 1`, `len = 1` (`1 - 1 <= 1`) $\rightarrow$ `maxLen = 1`.
- **`right = 1` (`'A'`):** `freq[A] = 2, maxFreq = 2`, `len = 2` (`2 - 2 <= 1`) $\rightarrow$ `maxLen = 2`.
- **`right = 2` (`'B'`):** `freq[B] = 1, maxFreq = 2`, `len = 3` (`3 - 2 <= 1`) $\rightarrow$ `maxLen = 3`.
- **`right = 3` (`'A'`):** `freq[A] = 3, maxFreq = 3`, `len = 4` (`4 - 3 <= 1`) $\rightarrow$ `maxLen = 4` (`"AABA"`).
- **`right = 4` (`'B'`):** `freq[B] = 2, maxFreq = 3`, `len = 5` (`5 - 3 = 2 > 1`):
  - Shrink `left = 0` (`--freq[A]` to `2`, `left = 1`), `len = 4` (`4 - 3 <= 1`) $\rightarrow$ `maxLen = 4`.
- **`right = 5` (`'B'`):** `freq[B] = 3, maxFreq = 3`, `len = 5` (`5 - 3 = 2 > 1`):
  - Shrink `left = 1` (`--freq[A]` to `1`, `left = 2`), `len = 4` $\rightarrow$ `maxLen = 4`.
- **`right = 6` (`'A'`):** `freq[A] = 2, maxFreq = 3`, `len = 5` (`5 - 3 = 2 > 1`):
  - Shrink `left = 2` (`--freq[B]` to `2`, `left = 3`), `len = 4` $\rightarrow$ `maxLen = 4`.

**Final Output:** `4`

### 4. Why This Works

Any valid window of length $L &gt; maxLen$ must contain some character appearing at least $L - k &gt; maxLen - k$ times. Since `maxFreq` always captures the true maximum frequency whenever a new record length is achieved, `maxLen` is guaranteed to be exact.

### 5. Important Edge Cases

- **`k == 0`:** Reduces to finding the longest contiguous run of identical uppercase characters.
- **`k >= s.size()`:** `(right - left + 1) - maxFreq <= k` always holds; returns `s.size()`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass without rescanning the 26-letter alphabet during shrink steps. |
| **Space** | $O(1)$ | Fixed `array<int, 26>` frequency table. |

&gt; **Interview Pattern:** Majority-Character Variable Window. When converting a substring to a single dominant character with at most $k$ edits, check `(windowLength - maxFreq) <= k` and let `maxFreq` stay monotonically non-decreasing.
