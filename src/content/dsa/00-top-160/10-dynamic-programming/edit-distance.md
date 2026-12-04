---
title: Edit Distance
order: 118
subsection: "Dynamic Programming"
difficulty: Medium
leetcode: https://leetcode.com/problems/edit-distance/
tags: [dsa, cpp, faang-160, dynamic-programming, string]
---

# LeetCode 72 — Edit Distance

**LeetCode:** [Edit Distance](https://leetcode.com/problems/edit-distance/)

## Problem

Given two strings `word1` and `word2`, return the **minimum number of operations** required to convert `word1` to `word2`. You have three operations permitted on a word: **Insert** a character, **Delete** a character, or **Replace** a character.

**Example:**
```text
Input:  word1 = "horse", word2 = "ros"
Output: 3
Explanation: horse -> rorse (replace 'h' with 'r') -> rose (remove 'r') -> ros (remove 'e').
```

---

## Optimal Approach: Levenshtein 1D Rolling Row Dynamic Programming ($O(\min(M, N))$ Space)

### 1. Core Intuition

Let `dp[i][j]` be the minimum edit operations converting `word1[0..i-1]` into `word2[0..j-1]`:
- **Base cases:** `dp[i][0] = i` (delete all `i` chars) and `dp[0][j] = j` (insert all `j` chars).
- **Characters match (`word1[i - 1] == word2[j - 1]`):** Zero cost—carry forward diagonal `dp[i - 1][j - 1]`.
- **Characters differ:** Take `1 + min({dp[i - 1][j] /* delete */, dp[i][j - 1] /* insert */, dp[i - 1][j - 1] /* replace */})`.

Using `prevDiag` to preserve `dp[i - 1][j - 1]`, compress the 2D matrix into a 1D row of size `min(M, N) + 1`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <numeric>
#include <string>
#include <utility>
#include <vector>
using namespace std;

class Solution {
public:
    int minDistance(string word1, string word2) {
        if (word1.size() < word2.size()) {
            swap(word1, word2); // Keep word2 shorter for O(min(M, N)) space
        }

        int m = static_cast<int>(word1.size());
        int n = static_cast<int>(word2.size());

        vector<int> dp(n + 1);
        iota(dp.begin(), dp.end(), 0); // dp[j] = j (row 0 base case)

        for (int i = 1; i <= m; ++i) {
            int prevDiag = dp[0]; // dp[i - 1][0] = i - 1
            dp[0] = i;            // dp[i][0] = i

            for (int j = 1; j <= n; ++j) {
                int temp = dp[j]; // Save dp[i - 1][j]
                if (word1[i - 1] == word2[j - 1]) {
                    dp[j] = prevDiag;
                } else {
                    dp[j] = 1 + min({dp[j], dp[j - 1], prevDiag});
                }
                prevDiag = temp;
            }
        }

        return dp[n];
    }
};
```

### 3. Detailed Dry Run

**Input:** `word1 = "horse"`, `word2 = "ros"` (`m = 5, n = 3`)

- Row 0: `dp = {0, 1, 2, 3}`.
- Row 1 (`'h'`): `dp = {1, 1, 2, 3}`.
- Row 2 (`'o'`): `dp = {2, 2, 1, 2}`.
- Row 3 (`'r'`): `dp = {3, 2, 2, 2}`.
- Row 4 (`'s'`): `dp = {4, 3, 3, 2}`.
- Row 5 (`'e'`): `dp = {5, 4, 4, 3}`.
- Returns `dp[3] = 3`.

**Final Output:** `3`

### 4. Why This Works

Setting `prevDiag = dp[0]; dp[0] = i;` at the start of every outer row iteration accurately initializes both `dp[i - 1][0]` and `dp[i][0]`, keeping the 1D transition bit-for-bit identical to the 2D Levenshtein table.

### 5. Important Edge Cases & Follow-Ups

- **One or both strings empty (`word1 = "", word2 = "abc"`):** Swaps so `word2 = ""` (`n = 0`), outer loop updates `dp[0] = 3`, returning `3`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(M \cdot N)$ | Evaluates all $M \cdot N$ prefix alignment pairs. |
| **Space** | $O(\min(M, N))$ | Single 1D buffer sized to the shorter string. |

> **Interview Pattern:** Levenshtein 3-Way Alignment DP (`1 + min({delete, insert, replace})`) with `prevDiag` 1D rolling row optimization.
