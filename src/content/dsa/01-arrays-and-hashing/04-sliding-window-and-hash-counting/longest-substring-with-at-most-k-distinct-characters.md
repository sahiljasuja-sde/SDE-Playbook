---
title: Longest Substring with At Most K Distinct Characters
order: 40
subsection: Sliding Window and Hash Counting
difficulty: Medium
leetcode: https://leetcode.com/problems/longest-substring-with-at-most-k-distinct-characters/
tags: [dsa, cpp, hashing, sliding-window, hash-map]
---

# LeetCode 340 — Longest Substring with At Most K Distinct Characters

**LeetCode:** [Longest Substring with At Most K Distinct Characters](https://leetcode.com/problems/longest-substring-with-at-most-k-distinct-characters/)

## Problem

Given a string `s` and an integer `k`, return the **length of the longest substring** of `s` that contains **at most `k` distinct characters**.

**Example:**
```text
Input:  s = "eceba", k = 2
Output: 3
Explanation: Substring "ece" has 2 distinct characters ('e' and 'c') and length 3.
```

---

## Optimal Approach: Variable Sliding Window + Active Character Frequency Map

### 1. Core Intuition

Maintain a window `[left, right]` and an `unordered_map<char, int> freq` tracking the active character counts inside `[left, right]`:
1. If `k == 0`, return `0` immediately.
2. Expand `right`: increment `++freq[s[right]]`.
3. Whenever `static_cast<int>(freq.size()) > k`, shrink from `left`: decrement `--freq[s[left]]`, and **erase `s[left]` from `freq` when its count hits `0`** so `freq.size()` always equals the exact number of distinct characters in the window!
4. Update `maxLen = max(maxLen, right - left + 1)`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <string>
#include <unordered_map>
using namespace std;

class Solution {
public:
    int lengthOfLongestSubstringKDistinct(string s, int k) {
        if (k <= 0 || s.empty()) return 0;

        unordered_map<char, int> freq;
        int left = 0;
        int maxLen = 0;

        for (int right = 0; right < static_cast<int>(s.size()); ++right) {
            ++freq[s[right]];

            while (static_cast<int>(freq.size()) > k) {
                char leftChar = s[left++];
                if (--freq[leftChar] == 0) {
                    freq.erase(leftChar);
                }
            }

            maxLen = max(maxLen, right - left + 1);
        }

        return maxLen;
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "eceba"`, `k = 2`

- `right = 0 ('e')`: `freq = {'e': 1}`, `maxLen = 1`.
- `right = 1 ('c')`: `freq = {'e': 1, 'c': 1}`, `maxLen = 2`.
- `right = 2 ('e')`: `freq = {'e': 2, 'c': 1}`, `maxLen = 3`.
- `right = 3 ('b')`: `freq = {'e': 2, 'c': 1, 'b': 1}` (`size = 3 > 2`):
  - Shrink `left = 0 ('e')`: `freq['e'] = 1` (`size = 3`).
  - Shrink `left = 1 ('c')`: `freq['c'] = 0` $\rightarrow$ erase `'c'` (`size = 2`), `left = 2`, `maxLen = 3`.
- `right = 4 ('a')`: `size = 3 > 2` $\rightarrow$ shrinks `left` to `4`, `maxLen = 3`.

**Final Output:** `3`

### 4. Why This Works

Erasing keys whose count reaches `0` preserves the invariant `freq.size() == distinct_chars(s[left..right])` in $O(1)$ average time per pointer move.

### 5. Important Edge Cases

- **`k == 0`:** Returns `0` before entering the loop.
- **`k >= s.size()`:** Window never shrinks; returns `s.size()`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Both `left` and `right` traverse `s` at most once. |
| **Space** | $O(k)$ | `freq` stores at most `k + 1` distinct keys at any instant. |

> **Interview Pattern:** At-Most-$K$ Distinct Sliding Window (`erase on count == 0`). Erase keys from the frequency map as soon as their window count hits `0` so `map.size()` directly measures distinctness.
