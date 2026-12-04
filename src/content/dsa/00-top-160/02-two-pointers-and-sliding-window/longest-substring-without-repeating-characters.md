---
title: Longest Substring Without Repeating Characters
order: 19
subsection: "Two Pointers & Sliding Window"
difficulty: Medium
leetcode: https://leetcode.com/problems/longest-substring-without-repeating-characters/
tags: [dsa, cpp, faang-160, sliding-window, hash-map, string]
---

# LeetCode 3 — Longest Substring Without Repeating Characters

**LeetCode:** [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/)

## Problem

Given a string `s`, find the length of the **longest substring** without repeating characters.

**Example:**
```text
Input:  s = "abcabcbb"
Output: 3
Explanation: The longest unique-character substring is "abc", with length 3.
```

---

## Optimal Approach: Dynamic Sliding Window with Direct Last-Seen Index Jump

### 1. Core Intuition

Maintain a duplicate-free window `[l, r]` and a direct-indexed table `lastSeen[256]` recording the most recent index of every ASCII character:
1. Initialize `lastSeen` to `-1` and `l = 0`.
2. For each right index `r`:
   - If `lastSeen[s[r]] >= l`, the duplicate lies **inside** the active window—jump `l` directly to `lastSeen[s[r]] + 1` in $O(1)$ without stepping one character at a time.
   - Record `lastSeen[s[r]] = r` and update `maxLen = max(maxLen, r - l + 1)`.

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

        int l = 0;
        int maxLen = 0;

        for (int r = 0; r < static_cast<int>(s.size()); ++r) {
            unsigned char ch = static_cast<unsigned char>(s[r]);
            if (lastSeen[ch] >= l) {
                l = lastSeen[ch] + 1;
            }
            lastSeen[ch] = r;
            maxLen = max(maxLen, r - l + 1);
        }

        return maxLen;
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "abba"`

- `r = 0 ('a')`: `lastSeen['a'] = 0`, `l = 0`, `maxLen = 1`.
- `r = 1 ('b')`: `lastSeen['b'] = 1`, `l = 0`, `maxLen = 2`.
- `r = 2 ('b')`: `lastSeen['b'] = 1 >= l (0)` $\rightarrow$ `l = 2`, `lastSeen['b'] = 2`, `maxLen = 2`.
- `r = 3 ('a')`: `lastSeen['a'] = 0 < l (2)` (stale index outside `[l, r]`!) $\rightarrow$ `l` stays `2`, `lastSeen['a'] = 3`, `maxLen = 2`.

**Final Output:** `2`

### 4. Why This Works

Checking `lastSeen[ch] >= l` (or equivalently `l = max(l, lastSeen[ch] + 1)`) prevents `l` from ever jumping **backward** to a duplicate located before the current window start.

### 5. Important Edge Cases & Follow-Ups

- **Empty string (`""`):** Loop runs 0 times and returns `0`.
- **Spaces, digits, and symbols (`"pwwkew"`, `" "`):** `array<int, 256>` handles the full extended ASCII range in $O(1)$ space and zero heap allocations.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single pass over `s` with $O(1)$ table lookup per character. |
| **Space** | $O(1)$ | Fixed 256-entry `std::array<int, 256>` regardless of input length. |

> **Interview Pattern:** Last-Seen Index Fast-Forward Window (`if (lastSeen[ch] >= l) l = lastSeen[ch] + 1;`). Always guard against stale indices left of `l`.
