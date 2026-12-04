---
title: Minimum Insertion Steps to Make a String Palindrome
order: 1063
difficulty: Hard
leetcode: https://leetcode.com/problems/minimum-insertion-steps-to-make-a-string-palindrome/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, lcs, palindrome, string]
subsection: "Dynamic Programming - Two Sequences and Longest Common Subsequence"
---

# LeetCode 1312 — Minimum Insertion Steps to Make a String Palindrome

**LeetCode:** [Minimum Insertion Steps to Make a String Palindrome](https://leetcode.com/problems/minimum-insertion-steps-to-make-a-string-palindrome/)

## Problem

Given a string `s`. In one step you can insert any character at any index of the string. Return *the minimum number of steps* to make `s` palindrome. A **Palindrome String** is one that reads the same backward as well as forward.

**Example:**
```text
Input:  s = "mbadm"
Output: 2
Explanation: Keep LPS "mam" (length 3) and insert 'd' and 'b' symmetrically -> "mbdadbm" or "mdbabdm" (5 - 3 = 2 insertions).
```

---

## Optimal Approach: Longest Palindromic Subsequence (`LCS(s, reverse(s))`) Reduction ($O(N)$ Space)

### 1. Core Intuition

Every character belonging to the **Longest Palindromic Subsequence (LPS)** of `s` already pairs symmetrically without needing any insertions, while every remaining character outside the LPS requires **1 mirrored insertion** on the opposite side of the string. Since $\text{LPS}(s) = \text{LCS}(s, \text{reverse}(s))$:
$$\text{minInsertions} = N - \text{LCS}\big(s,\; \text{reverse}(s)\big)$$

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

class Solution {
public:
    int minInsertions(string s) {
        int n = static_cast<int>(s.size());
        string rev(s.rbegin(), s.rend());

        vector<int> dp(n + 1, 0);

        for (int i = 1; i <= n; ++i) {
            int prevDiag = 0;
            for (int j = 1; j <= n; ++j) {
                int savedTop = dp[j];
                if (s[i - 1] == rev[j - 1]) {
                    dp[j] = 1 + prevDiag;
                } else {
                    dp[j] = max(dp[j], dp[j - 1]);
                }
                prevDiag = savedTop;
            }
        }

        return n - dp[n];
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "leetcode"` (`n = 8`, `rev = "edocteel"`)

- Longest common subsequence of `"leetcode"` and `"edocteel"` is `"eee"` (or `"ede"`, length `3`).
- `minInsertions = 8 - 3 = 5`.

**Final Output:** `5`

### 4. Why This Works

Any palindrome formed by inserting `k` characters into `s` has total length `n + k` and contains `s` as a subsequence of length `n`, meaning at least `n - k` characters of `s` match their symmetric partners in `s` itself—so `n - k <= LPS(s)`, i.e., `k >= n - LPS(s)`.

### 5. Important Edge Cases & Follow-Ups

- **Already a palindrome (`s = "zzazz"`):** `LCS(s, rev) = 5`, returning `5 - 5 = 0`.
- **Follow-up — Minimum Deletions to Make Palindrome:** Identical formula `n - LPS(s)` (deleting unmatched characters costs the exact same count as mirroring them).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(N^2)$ | Runs standard LCS between `s` and `reverse(s)`. |
| **Space** | $O(N)$ | Reversed string `rev` plus single rolling 1D DP row of size `N + 1`. |

> **Interview Pattern:** Palindrome Edit Duality (`minInsertions = minDeletions = N - LCS(s, reverse(s))`).
