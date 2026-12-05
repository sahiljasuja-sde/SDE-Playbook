---
title: Delete Operation for Two Strings
order: 1060
difficulty: Medium
leetcode: https://leetcode.com/problems/delete-operation-for-two-strings/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, lcs, string]
subsection: "Dynamic Programming - Two Sequences and Longest Common Subsequence"
---

# LeetCode 583 — Delete Operation for Two Strings

**LeetCode:** [Delete Operation for Two Strings](https://leetcode.com/problems/delete-operation-for-two-strings/)

## Problem

Given two strings `word1` and `word2`, return *the minimum number of **steps** required to make `word1` and `word2` the same*. In one **step**, you can delete exactly one character in either string.

**Example:**
```text
Input:  word1 = "sea", word2 = "eat"
Output: 2
Explanation: Delete 's' from "sea" -> "ea", then delete 't' from "eat" -> "ea" (2 deletions).
```

---

## Optimal Approach: Direct LCS Reduction (`M + N - 2 * LCS`) ($O(\min(M, N))$ Space)

### 1. Core Intuition

When only **character deletions** are allowed, the final equal string must be a **common subsequence** of both `word1` and `word2`. Maximizing the length of that preserved common subsequence (`L = LCS(word1, word2)`) simultaneously minimizes the number of deleted characters across both strings:
$$\text{minDeletions} = (M - L) + (N - L) = M + N - 2 \cdot \text{LCS}(\text{word1}, \text{word2})$$

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <string>
#include <utility>
#include <vector>
using namespace std;

class Solution {
public:
    int minDistance(string word1, string word2) {
        if (word1.size() < word2.size()) {
            swap(word1, word2);
        }

        int m = static_cast<int>(word1.size());
        int n = static_cast<int>(word2.size());
        vector<int> dp(n + 1, 0);

        for (int i = 1; i <= m; ++i) {
            int prevDiag = 0;
            for (int j = 1; j <= n; ++j) {
                int savedTop = dp[j];
                if (word1[i - 1] == word2[j - 1]) {
                    dp[j] = 1 + prevDiag;
                } else {
                    dp[j] = max(dp[j], dp[j - 1]);
                }
                prevDiag = savedTop;
            }
        }

        return m + n - 2 * dp[n];
    }
};
```

### 3. Detailed Dry Run

**Input:** `word1 = "leetcode"`, `word2 = "etco"` (`m = 8, n = 4`)

- `LCS("leetcode", "etco") = 4` (`"etco"`).
- `minDeletions = 8 + 4 - 2 * 4 = 4`.

**Final Output:** `4`

### 4. Why This Works

Any valid deletion sequence leaves `L` matching characters untouched and removes the remaining `M - L` characters from `word1` and `N - L` characters from `word2`, so `L = LCS` achieves the exact minimum.

### 5. Important Edge Cases & Follow-Ups

- **Completely disjoint strings (`word1 = "ab", word2 = "cd"`):** `LCS = 0`, returning `2 + 2 - 0 = 4` (delete every character to leave empty strings `"" == ""`).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(M \cdot N)$ | Computes `LCS(word1, word2)` in $M \cdot N$ steps. |
| **Space** | $O(\min(M, N))$ | Single 1D rolling row sized to the shorter string. |

> **Interview Pattern:** Deletion-Only Edit Distance = `M + N - 2 * LCS(A, B)`.
