---
title: Replace the Substring for Balanced String
order: 22
subsection: Sliding Window
difficulty: Medium
tags: [dsa, cpp, sliding-window, string]
---

# LeetCode 1234 — Replace the Substring for Balanced String

**LeetCode:** [#1234 Replace the Substring for Balanced String](https://leetcode.com/problems/replace-the-substring-for-balanced-string/) · Medium

## Problem

You are given a string `s` of length `n` (where `n` is a multiple of `4`) containing only four kinds of characters: `'Q'`, `'W'`, `'E'`, and `'R'`. A string is **balanced** if each of its characters appears `n / 4` times.

Return the **minimum** length of a contiguous substring that can be replaced with **any** other string of the same length to make `s` balanced. If `s` is already balanced, return `0`.

**Example:**
```text
Input:  s = "QQWE"
Output: 1
Explanation: Replace one 'Q' with 'R' to get "RQWE" (or "QRWE"), where each character appears 4 / 4 = 1 time.
```

---

## Optimal Approach: Variable Sliding Window Tracking Outside Frequencies

### 1. Core Intuition

Instead of tracking what is *inside* the window `[left, right]`, track the frequency of `'Q'`, `'W'`, `'E'`, and `'R'` **outside** the window `[left, right]`:
- Because we can replace the substring `s[left..right]` with any characters we want, we can balance the entire string **if and only if every character count outside `[left, right]` is $\le n / 4$** (any character appearing $&gt; n / 4$ times outside cannot be removed because outside characters are fixed!).
- As `right` expands, `s[right]` enters the window (leaving the outside region), so decrement `outside[s[right]]`.
- While all four `outside` counts are $\le n / 4$, record `right - left + 1` and shrink `left` (putting `s[left]` back into `outside`).

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <array>
#include <string>
using namespace std;

class Solution {
public:
    int balancedString(string s) {
        int n = static_cast<int>(s.size());
        int target = n / 4;

        array<int, 128> outside{};
        for (char c : s) {
            ++outside[static_cast<unsigned char>(c)];
        }

        // Already balanced
        if (outside['Q'] == target && outside['W'] == target &&
            outside['E'] == target && outside['R'] == target) {
            return 0;
        }

        int left = 0;
        int minLen = n;

        for (int right = 0; right < n; ++right) {
            --outside[static_cast<unsigned char>(s[right])];

            // Shrink window while no character outside exceeds n / 4
            while (left <= right &&
                   outside['Q'] <= target && outside['W'] <= target &&
                   outside['E'] <= target && outside['R'] <= target) {
                minLen = min(minLen, right - left + 1);
                ++outside[static_cast<unsigned char>(s[left++])];
            }
        }

        return minLen;
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "QQWE"` (`n = 4`, `target = 4 / 4 = 1`)  
**Initial `outside` counts:** `Q: 2, W: 1, E: 1, R: 0`

- **`right = 0` (`'Q'`):** move `s[0]` into window $\rightarrow$ `outside = {Q: 1, W: 1, E: 1, R: 0}`.
  - All outside counts $\le 1$!
  - Record `minLen = min(4, 0 - 0 + 1) = 1`.
  - Shrink `left = 0` (`'Q'` returns outside) $\rightarrow$ `outside['Q'] = 2 > 1`, `left = 1` (exit `while`).
- **`right = 1` (`'Q'`):** move `s[1]` into window $\rightarrow$ `outside = {Q: 1, W: 1, E: 1, R: 0}`.
  - All outside counts $\le 1$!
  - Record `minLen = min(1, 1 - 1 + 1) = 1`.
  - Shrink `left = 1` $\rightarrow$ `outside['Q'] = 2 > 1`, `left = 2`.
- **`right = 2, 3` (`'W'`, `'E'`):** `outside['Q']` stays `2 > 1`, so `while` never triggers.

**Final Output:** `1`

### 4. Why This Works

The sum of all counts inside and outside `[left, right]` is $n = 4 \cdot target$. Whenever every character has outside count $c_{\text{out}}(x) \le target$, the exact deficit $\sum_x (target - c_{\text{out}}(x))$ equals `right - left + 1`, so replacing `[left, right]` with those missing characters always produces a balanced string.

### 5. Important Edge Cases

- **Already balanced string:** `s = "QWER"` $\rightarrow$ early check returns `0` immediately (without that check, `left <= right` would have a minimum window of `1`).
- **All identical characters:** `s = "QQQQ"` (`target = 1`) $\rightarrow$ `outside['Q']` drops to `1` at `right = 2`, returning `3`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Initial count pass plus single sliding-window pass with $O(1)$ checks. |
| **Space** | $O(1)$ | Fixed 128-element `std::array<int, 128>` frequency array. |

&gt; **Interview Pattern:** Complement / Outside-Window Sliding Window. When you are allowed to overwrite a contiguous substring `[left, right]` freely, check validity against the **remaining outside elements** (`outside[x] <= limit`).
