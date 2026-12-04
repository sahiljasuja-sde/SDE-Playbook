---
title: Edit Distance
order: 16
difficulty: Medium
leetcode: https://leetcode.com/problems/edit-distance/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, lcs, string]
subsection: "Dynamic Programming - Two Sequences and Longest Common Subsequence"
---

# LeetCode 72 — Edit Distance

**LeetCode:** [Edit Distance](https://leetcode.com/problems/edit-distance/)

## Problem

Given two strings `word1` and `word2`, return *the minimum number of operations required to convert `word1` to `word2`*. You have the following three operations permitted on a word:
- Insert a character
- Delete a character
- Replace a character

**Example:**
```text
Input:  word1 = "horse", word2 = "ros"
Output: 3
Explanation: horse -> rorse (replace 'h' with 'r') -> rose (remove 'r') -> ros (remove 'e').
```

---

## Optimal Approach: Levenshtein 3-Operation Rolling 1D DP ($O(N)$ Space)

### 1. Core Intuition

Let `dp[i][j]` be the minimum edit operations converting prefix `word1[0 .. i - 1]` into `word2[0 .. j - 1]`:
- **Base cases:** `dp[i][0] = i` (delete all `i` chars) and `dp[0][j] = j` (insert all `j` chars).
- **Characters match (`word1[i - 1] == word2[j - 1]`):** Zero cost needed at this step: `dp[i][j] = dp[i - 1][j - 1]`.
- **Characters differ (`word1[i - 1] != word2[j - 1]`):** Pay `1` operation for the cheapest of the three transitions:
  1. **Replace `word1[i - 1]` with `word2[j - 1]`:** `1 + dp[i - 1][j - 1]` (`1 + prevDiag`)
  2. **Delete `word1[i - 1]`:** `1 + dp[i - 1][j]` (`1 + top`)
  3. **Insert `word2[j - 1]`:** `1 + dp[i][j - 1]` (`1 + left`)

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <numeric>
#include <string>
#include <vector>
using namespace std;

class Solution {
public:
    int minDistance(string word1, string word2) {
        int m = static_cast<int>(word1.size());
        int n = static_cast<int>(word2.size());

        vector<int> dp(n + 1);
        iota(dp.begin(), dp.end(), 0); // Base case: row 0 = {0, 1, 2, ..., n}

        for (int i = 1; i <= m; ++i) {
            int prevDiag = dp[0]; // dp[i - 1][0] = i - 1
            dp[0] = i;            // dp[i][0] = i

            for (int j = 1; j <= n; ++j) {
                int savedTop = dp[j];
                if (word1[i - 1] == word2[j - 1]) {
                    dp[j] = prevDiag;
                } else {
                    dp[j] = 1 + min({prevDiag, dp[j], dp[j - 1]});
                }
                prevDiag = savedTop;
            }
        }

        return dp[n];
    }
};
```

### 3. Detailed Dry Run

**Input:** `word1 = "horse"`, `word2 = "ros"` (`m = 5, n = 3`)

- Init (`i = 0`): `dp = {0, 1, 2, 3}`.
- `i = 1 ('h')`: `dp = {1, 1, 2, 3}`.
- `i = 2 ('o')`: `'o' == 'o'` at `j = 2` (`prevDiag = 1`) $\rightarrow$ `dp = {2, 2, 1, 2}`.
- `i = 3 ('r')`: `'r' == 'r'` at `j = 1` (`prevDiag = 2`) $\rightarrow$ `dp = {3, 2, 2, 2}`.
- `i = 4 ('s')`: `'s' == 's'` at `j = 3` (`prevDiag = 2`) $\rightarrow$ `dp = {4, 3, 3, 2}`.
- `i = 5 ('e')`: no matches $\rightarrow$ `dp = {5, 4, 4, 3}`.

**Final Output:** `3`

### 4. Why This Works

Setting `prevDiag = dp[0]` before updating `dp[0] = i` at the start of every row preserves the exact left-column boundary `dp[i - 1][0] = i - 1` for column `j = 1`.

### 5. Important Edge Cases & Follow-Ups

- **Either string empty (`word1 = "", word2 = "abc"`):** `m = 0` skips outer loop and returns `dp[3] = 3`.
- **Follow-up — One Edit Distance (LC 161):** When checking `distance <= 1`, use a single $O(\min(M, N))$ two-pointer scan rather than $O(M \cdot N)$ DP.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(M \cdot N)$ | Evaluates all $M \cdot N$ prefix pairs in constant time. |
| **Space** | $O(N)$ | Single 1D rolling row of size `n + 1` (swapping shorter string into `word2` yields $O(\min(M, N))$). |

> **Interview Pattern:** Levenshtein 3-Neighbor Grid (`match -> prevDiag`, `mismatch -> 1 + min({replace: prevDiag, delete: top, insert: left})`).
