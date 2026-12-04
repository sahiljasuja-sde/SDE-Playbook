---
title: Longest Substring Without Repeating Characters
order: 7
subsection: Sliding Window
difficulty: Medium
tags: [dsa, cpp, sliding-window, string, hashing]
---

# LeetCode 3 — Longest Substring Without Repeating Characters

**LeetCode:** [#3 Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/) · Medium

## Problem

Given a string `s`, find the length of the **longest substring** without repeating characters.

**Example:**
```text
Input:  s = "abcabcbb"
Output: 3
Explanation: The answer is "abc", with length 3.
```

---

## Optimal Approach: Variable Sliding Window with Last-Seen Index Jump

### 1. Core Intuition

Maintain a valid window `s[left..right]` where all characters are pairwise distinct. Instead of incrementing `left` one character at a time while shrinking a frequency map, store `lastSeen[c]`—the most recent index where character `c` appeared:
1. When expanding to `right`, check if `lastSeen[s[right]] >= left`.
2. If so, `s[right]` already exists inside the active window `[left, right - 1]`. Jump `left` directly to `lastSeen[s[right]] + 1` in $O(1)$ time!
3. Update `lastSeen[s[right]] = right` and record `maxLen = max(maxLen, right - left + 1)`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <array>
#include <string>
using namespace std;

class Solution {
public:
    int lengthOfLongestSubstring(string s) {
        array<int, 256> lastSeen;
        lastSeen.fill(-1);

        int left = 0;
        int maxLen = 0;

        for (int right = 0; right < static_cast<int>(s.size()); ++right) {
            unsigned char ch = static_cast<unsigned char>(s[right]);

            // If ch appeared inside the current window [left, right - 1], jump left past it
            if (lastSeen[ch] >= left) {
                left = lastSeen[ch] + 1;
            }

            lastSeen[ch] = right;
            maxLen = max(maxLen, right - left + 1);
        }

        return maxLen;
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "abcabcbb"`  
**Initially:** `left = 0, maxLen = 0, lastSeen = {-1, ...}`

- **`right = 0` (`'a'`):** `lastSeen['a'] = -1 < 0` $\rightarrow$ `lastSeen['a'] = 0`, `maxLen = 1` (`"a"`).
- **`right = 1` (`'b'`):** `lastSeen['b'] = -1 < 0` $\rightarrow$ `lastSeen['b'] = 1`, `maxLen = 2` (`"ab"`).
- **`right = 2` (`'c'`):** `lastSeen['c'] = -1 < 0` $\rightarrow$ `lastSeen['c'] = 2`, `maxLen = 3` (`"abc"`).
- **`right = 3` (`'a'`):** `lastSeen['a'] = 0 >= left (0)` $\rightarrow$ jump `left = 0 + 1 = 1`, `lastSeen['a'] = 3`, `maxLen = max(3, 3 - 1 + 1) = 3` (`"bca"`).
- **`right = 4` (`'b'`):** `lastSeen['b'] = 1 >= left (1)` $\rightarrow$ jump `left = 1 + 1 = 2`, `lastSeen['b'] = 4`, `maxLen = 3` (`"cab"`).
- **`right = 5` (`'c'`):** `lastSeen['c'] = 2 >= left (2)` $\rightarrow$ jump `left = 2 + 1 = 3`, `lastSeen['c'] = 5`, `maxLen = 3` (`"abc"`).
- **`right = 6` (`'b'`):** `lastSeen['b'] = 4 >= left (3)` $\rightarrow$ jump `left = 4 + 1 = 5`, `lastSeen['b'] = 6`, `maxLen = 3` (`"cb"`).
- **`right = 7` (`'b'`):** `lastSeen['b'] = 6 >= left (5)` $\rightarrow$ jump `left = 6 + 1 = 7`, `lastSeen['b'] = 7`, `maxLen = 3` (`"b"`).

**Final Output:** `3`

### 4. Why This Works

Checking `lastSeen[ch] >= left` ensures `left` **never moves backward** when encountering stale occurrences that were already evicted before `left` (for example, in `"abba"`, when `right = 3` sees `'a'`, `lastSeen['a'] = 0 < left (2)`, so `left` stays at `2`).

### 5. Important Edge Cases

- **Stale index trap (`"abba"`):** Without `lastSeen[ch] >= left`, seeing the second `'a'` would wrongly reset `left` backward from `2` to `1`.
- **Empty string `""`:** Loop runs 0 times and returns `0`.
- **Printable ASCII (spaces, digits, symbols):** Using `array<int, 256>` with `unsigned char` handles all characters safely without hash collisions.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single pass where `right` moves from `0` to `n - 1` with $O(1)$ array lookups. |
| **Space** | $O(1)$ | Fixed 256-integer lookup table independent of string length. |

&gt; **Interview Pattern:** Variable Sliding Window with Index Jump. When uniqueness is required, storing `lastSeen[char]` lets `left` jump directly past the conflicting duplicate in $O(1)$ without a `while` shrink loop.
