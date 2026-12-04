---
title: Number of Substrings Containing All Three Characters
order: 17
subsection: Sliding Window
difficulty: Medium
tags: [dsa, cpp, sliding-window, string]
---

# LeetCode 1358 — Number of Substrings Containing All Three Characters

**LeetCode:** [#1358 Number of Substrings Containing All Three Characters](https://leetcode.com/problems/number-of-substrings-containing-all-three-characters/) · Medium

## Problem

Given a string `s` consisting only of characters `'a'`, `'b'`, and `'c'`, return the number of substrings containing **at least** one occurrence of all these characters `'a'`, `'b'`, and `'c'`.

**Example:**
```text
Input:  s = "abcabc"
Output: 10
Explanation: The substrings containing at least one 'a', 'b', and 'c' are:
"abc", "abca", "abcab", "abcabc", "bca", "bcab", "bcabc", "cab", "cabc", and "abc".
```

---

## Optimal Approach: Last-Seen Index Tracking (Prefix Extension Counting)

### 1. Core Intuition

Fix the right endpoint `i` of a substring `s[start..i]`. For `s[start..i]` to contain `'a'`, `'b'`, and `'c'`, `start` must be at or before the **most recent occurrence** of all three characters:
$$start \le last['a'], \quad start \le last['b'], \quad start \le last['c']$$

Combining these three inequalities gives:
$$0 \le start \le \min(last['a'],\; last['b'],\; last['c'])$$

Let `minLast = min({last[0], last[1], last[2]})`.
- If any character has not appeared yet (`minLast == -1`), `minLast + 1 == 0` valid substrings end at `i`.
- Otherwise, every starting index `0, 1, ..., minLast` forms a valid substring ending at `i`—contributing `minLast + 1` substrings in $O(1)$ time!

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <string>
using namespace std;

class Solution {
public:
    int numberOfSubstrings(string s) {
        int last[3] = {-1, -1, -1};
        int count = 0;

        for (int i = 0; i < static_cast<int>(s.size()); ++i) {
            last[s[i] - 'a'] = i;

            int minLast = min({last[0], last[1], last[2]});
            count += (minLast + 1);
        }

        return count;
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "abcabc"`  
**Initially:** `last = {-1, -1, -1}`, `count = 0`

- **`i = 0` (`'a'`):** `last = {0, -1, -1}`, `minLast = -1` $\rightarrow$ `count += 0` (`0`).
- **`i = 1` (`'b'`):** `last = {0, 1, -1}`, `minLast = -1` $\rightarrow$ `count += 0` (`0`).
- **`i = 2` (`'c'`):** `last = {0, 1, 2}`, `minLast = 0` $\rightarrow$ `count += 1` (`"abc"`, `count = 1`).
- **`i = 3` (`'a'`):** `last = {3, 1, 2}`, `minLast = 1` $\rightarrow$ `count += 2` (`"bca"`, `"abca"`, `count = 3`).
- **`i = 4` (`'b'`):** `last = {3, 4, 2}`, `minLast = 2` $\rightarrow$ `count += 3` (`"cab"`, `"bcab"`, `"abcab"`, `count = 6`).
- **`i = 5` (`'c'`):** `last = {3, 4, 5}`, `minLast = 3` $\rightarrow$ `count += 4` (`"abc"`, `"cabc"`, `"bcabc"`, `"abcabc"`, `count = 10`).

**Final Output:** `10`

### 4. Why This Works

Every substring is uniquely determined by its right index `i` and left index `start`. For a fixed `i`, `[minLast, i]` is the **shortest** valid window ending at `i`, and prepending any characters from `0` to `minLast - 1` preserves all three characters.

### 5. Important Edge Cases

- **Missing character across entire string:** `s = "aaabbb"` $\rightarrow$ `last[2]` remains `-1`, `minLast + 1` is `0` on every iteration, returning `0`.
- **Minimum length 3:** `s = "cab"` $\rightarrow$ at `i = 2`, `minLast = 0`, returns `1`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass over `s` with $O(1)$ operations per index. |
| **Space** | $O(1)$ | Fixed 3-element integer array `last[3]`. |

&gt; **Interview Pattern:** At-Least-All-Required Prefix Counting. When counting substrings containing **at least** one of each required symbol, track the latest index of each symbol; `[minLast, i]` is the tightest valid window, so `minLast + 1` prefixes are valid.
