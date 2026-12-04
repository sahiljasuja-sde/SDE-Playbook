---
title: Minimum Number of Steps to Make Two Strings Anagram
order: 26
subsection: Frequency Counting and Anagrams
difficulty: Medium
leetcode: https://leetcode.com/problems/minimum-number-of-steps-to-make-two-strings-anagram/
tags: [dsa, cpp, hashing, frequency-array, string]
---

# LeetCode 1347 — Minimum Number of Steps to Make Two Strings Anagram

**LeetCode:** [Minimum Number of Steps to Make Two Strings Anagram](https://leetcode.com/problems/minimum-number-of-steps-to-make-two-strings-anagram/)

## Problem

You are given two strings of the **same length** `s` and `t`. In one step you can choose **any character** of `t` and replace it with another character. Return the **minimum number of steps** to make `t` an anagram of `s`.

**Example:**
```text
Input:  s = "bab", t = "aba"
Output: 1
Explanation: Replace the first 'a' in t with 'b' to get "bba", which is an anagram of "bab".
```

---

## Optimal Approach: Net Frequency Surplus Sum (`array<int, 26>`)

### 1. Core Intuition

Compute the net frequency difference `diff[c] = count_s(c) - count_t(c)` for all 26 lowercase letters:
- Since `s.size() == t.size()`, the sum of all positive differences (characters where `s` has **more** copies than `t`) equals the sum of all negative differences (characters where `t` has **excess** copies).
- Every replacement in `t` simultaneously removes one excess character in `t` (`diff < 0`) and supplies one missing character needed to match `s` (`diff > 0`).
- Therefore, the minimum steps equal $\sum_{c: \text{diff}[c] > 0} \text{diff}[c]$.

### 2. Optimal C++ Solution

```cpp
#include <array>
#include <string>
using namespace std;

class Solution {
public:
    int minSteps(string s, string t) {
        array<int, 26> diff{};

        for (size_t i = 0; i < s.size(); ++i) {
            ++diff[s[i] - 'a'];
            --diff[t[i] - 'a'];
        }

        int steps = 0;
        for (int delta : diff) {
            if (delta > 0) {
                steps += delta;
            }
        }

        return steps;
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "leetcode"`, `t = "practice"`

- **`diff` (`s - t`):**
  - `'l': +1`, `'d': +1`, `'o': +1`, `'e': 3 - 1 = +2` (total surplus = `1 + 1 + 1 + 2 = 5`).
  - `'p': -1`, `'r': -1`, `'a': -1`, `'i': -1`, `'c': 1 - 2 = -1` (total deficit = `-5`).
- **Sum of positive `delta`:** `5`.

**Final Output:** `5`

### 4. Why This Works

Each single-character edit reduces $\sum |\text{diff}[c]|$ by at most `2` (one `+1` drops by `1` and one `-1` rises by `1`), so $\frac{1}{2}\sum |\text{diff}[c]| = \sum_{\text{diff}[c] > 0} \text{diff}[c]$ is both achievable and strictly optimal.

### 5. Important Edge Cases

- **Already anagrams (`s = "anagram", t = "nagaram"`):** Every `delta == 0`, returns `0`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass over `s` and `t` plus a 26-element loop. |
| **Space** | $O(1)$ | Fixed 26-integer stack array. |

> **Interview Pattern:** Multiset Edit Distance (`sum of positive frequency deltas`). Converting one equal-length multiset into another via single-item substitutions always takes $\sum \max(0, \text{freq}_A(x) - \text{freq}_B(x))$ operations.
