---
title: Longest Substring Without Repeating Characters
order: 37
subsection: Sliding Window and Hash Counting
difficulty: Medium
leetcode: https://leetcode.com/problems/longest-substring-without-repeating-characters/
tags: [dsa, cpp, hashing, sliding-window, string]
---

# LeetCode 3 — Longest Substring Without Repeating Characters

**LeetCode:** [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/)

## Problem

Given a string `s`, find the **length of the longest contiguous substring** without repeating characters.

**Example:**
```text
Input:  s = "abcabcbb"
Output: 3
Explanation: The longest substring without duplicate characters is "abc", with length 3.
```

---

## Optimal Approach: Sliding Window + Last-Seen ASCII Index Table (`array<int, 256>`)

### 1. Core Intuition

Maintain a valid window `[left, right]` containing only unique characters, along with `lastSeen[256]` (initialized to `-1`) storing the most recent index of every ASCII character:
1. Advance `right` from `0` to `n - 1` and let `c = s[right]`.
2. If `lastSeen[c] >= left`, then `c` already exists **inside the current window** `[left, right - 1]`. Jump `left` directly to `lastSeen[c] + 1` in $O(1)$ instead of advancing `left` one step at a time!
3. Update `lastSeen[c] = right` and `maxLen = max(maxLen, right - left + 1)`.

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
            unsigned char c = static_cast<unsigned char>(s[right]);

            if (lastSeen[c] >= left) {
                left = lastSeen[c] + 1;
            }

            lastSeen[c] = right;
            maxLen = max(maxLen, right - left + 1);
        }

        return maxLen;
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "abba"`

- `right = 0 ('a')`: `lastSeen['a'] = 0`, `left = 0`, `maxLen = 1`.
- `right = 1 ('b')`: `lastSeen['b'] = 1`, `left = 0`, `maxLen = 2`.
- `right = 2 ('b')`: `lastSeen['b'] = 1 >= left (0)` $\rightarrow$ `left = 2`, `lastSeen['b'] = 2`, `maxLen = 2`.
- `right = 3 ('a')`: `lastSeen['a'] = 0 < left (2)` (stale index outside window, ignored!) $\rightarrow$ `left` stays `2`, `lastSeen['a'] = 3`, `maxLen = max(2, 3 - 2 + 1) = 2`.

**Final Output:** `2`

### 4. Why This Works

Checking `lastSeen[c] >= left` (equivalent to `left = max(left, lastSeen[c] + 1)`) ensures `left` never moves backward when encountering characters whose previous copy lies before the current window.

### 5. Important Edge Cases

- **Empty string (`""`):** Returns `0`.
- **Spaces, digits, and symbols:** Covered seamlessly by the 256-entry `unsigned char` table.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single pass where `right` visits each character once and `left` jumps in $O(1)$. |
| **Space** | $O(1)$ | Fixed 256-integer stack array. |

> **Interview Pattern:** Jump-Ahead Sliding Window (`if (lastSeen[c] >= left) left = lastSeen[c] + 1`). Storing last-seen indices lets `left` leap past duplicate elements in a single step rather than shrinking incrementally.
