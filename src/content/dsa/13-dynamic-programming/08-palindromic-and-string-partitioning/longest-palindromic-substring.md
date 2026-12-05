---
title: Longest Palindromic Substring
order: 1067
difficulty: Medium
leetcode: https://leetcode.com/problems/longest-palindromic-substring/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, palindrome, two-pointers, string]
subsection: "Dynamic Programming - Palindromic and String Partitioning"
---

# LeetCode 5 — Longest Palindromic Substring

**LeetCode:** [Longest Palindromic Substring](https://leetcode.com/problems/longest-palindromic-substring/)

## Problem

Given a string `s`, return *the longest **palindromic** **substring** in `s`*.

**Example:**
```text
Input:  s = "babad"
Output: "bab"
Explanation: "aba" is also a valid answer.
```

---

## Optimal Approach: Odd/Even Center-Expansion DP ($O(1)$ Auxiliary Space)

### 1. Core Intuition

Standard 2D boolean interval DP (`isPal[l][r] = (s[l] == s[r]) && isPal[l + 1][r - 1]`) requires $O(n^2)$ memory, whereas expanding outward along the **same diagonal transitions** from each of the `2n - 1` centers cuts auxiliary space to $O(1)$:
1. For each index `center` in `0 .. n - 1`, expand two pointers `(l, r)` while `l >= 0 && r < n && s[l] == s[r]`:
   - **Odd-length palindromes:** Start at `(center, center)`.
   - **Even-length palindromes:** Start at `(center, center + 1)`.
2. After the loop terminates, the maximal palindrome around that center spans `[l + 1, r - 1]` of length `r - l - 1`; update `(bestStart, bestLen)` whenever `r - l - 1 > bestLen`.

### 2. Optimal C++ Solution

```cpp
#include <string>
using namespace std;

class Solution {
public:
    string longestPalindrome(string s) {
        int n = static_cast<int>(s.size());
        int bestStart = 0;
        int bestLen = 1;

        auto expand = [&](int l, int r) {
            while (l >= 0 && r < n && s[l] == s[r]) {
                --l;
                ++r;
            }
            int len = r - l - 1;
            if (len > bestLen) {
                bestLen = len;
                bestStart = l + 1;
            }
        };

        for (int center = 0; center < n; ++center) {
            expand(center, center);     // Odd-length center
            expand(center, center + 1); // Even-length center
        }

        return s.substr(bestStart, bestLen);
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "cbbd"` (`n = 4`)

- `center = 0`: `(0,0) -> "c"` (`len = 1`); `(0,1)` fails immediately.
- `center = 1`: `(1,1) -> "b"`; `(1,2)` matches `'b' == 'b'`, expands to `(0,3)` (`'c' != 'd'`) $\rightarrow$ `bestStart = 1, bestLen = 2` (`"bb"`).
- `center = 2`: `(2,2) -> "b"`; `(2,3)` fails.
- `center = 3`: `(3,3) -> "d"`.
- Returns `s.substr(1, 2) = "bb"`.

**Final Output:** `"bb"`

### 4. Why This Works

Every palindromic substring has a unique center (either a single character for odd length or an adjacent pair for even length) and grows strictly by matching symmetric endpoints `s[l] == s[r]`.

### 5. Important Edge Cases & Follow-Ups

- **Single character (`s = "a"`):** `bestStart = 0, bestLen = 1`, returns `"a"`.
- **Follow-up — $O(n)$ Manacher's Algorithm:** Exploits mirror symmetry inside the rightmost known palindrome boundary to achieve strict linear time when $n > 10^4$.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n^2)$ | Expands up to $O(n)$ steps across `2n - 1` centers (terminates early on mismatches). |
| **Space** | $O(1)$ | Uses only constant index pointers outside the returned substring. |

> **Interview Pattern:** Center Expansion (`expand(i, i)` + `expand(i, i + 1)`). Preferred over $O(n^2)$-space 2D boolean DP unless multiple $O(1)$ range queries `isPal[l][r]` are needed later.
