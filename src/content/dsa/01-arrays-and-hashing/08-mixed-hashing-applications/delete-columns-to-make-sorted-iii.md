---
title: Delete Columns to Make Sorted III
order: 60
subsection: Mixed Hashing Applications
difficulty: Hard
leetcode: https://leetcode.com/problems/delete-columns-to-make-sorted-iii/
tags: [dsa, cpp, dynamic-programming, lis, matrix]
---

# LeetCode 960 — Delete Columns to Make Sorted III

**LeetCode:** [Delete Columns to Make Sorted III](https://leetcode.com/problems/delete-columns-to-make-sorted-iii/)

## Problem

You are given an array of `n` strings `strs`, all of the same length `m`. Choose any set of deletion column indices such that after deletions, **every individual row** in `strs` is in non-decreasing lexicographical order (`strs[r][c1] <= strs[r][c2]` for all rows `r`). Return the **minimum possible number of columns to delete**.

**Example:**
```text
Input:  strs = {"babca", "bbazb"}
Output: 3
Explanation: Keep columns 2 ("ba") and 4 ("ab") -> {"ba", "ab"}, deleting 5 - 2 = 3 columns.
```

---

## Optimal Approach: Multi-Row Column Longest Increasing Subsequence (LIS DP)

### 1. Core Intuition

Minimizing deleted columns is equivalent to **maximizing the number of kept columns** `maxKeep` (`ans = m - maxKeep`).

Define a partial order between two columns `j < i`: column `i` can immediately follow column `j` **if and only if every row is non-decreasing across `(j, i)`**:
$$\forall r \in [0, n - 1]: \quad strs[r][j] \le strs[r][i]$$

Run standard $O(m^2)$ **Longest Increasing Subsequence (LIS)** dynamic programming across the `m` columns:
- Let `dp[i]` be the maximum number of kept columns ending at column `i` (initialized to `1`).
- For each `i = 0 .. m - 1` and each `j = 0 .. i - 1`, if `allRowsNonDecreasing(j, i)`, set `dp[i] = max(dp[i], dp[j] + 1)`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

class Solution {
public:
    int minDeletionSize(vector<string>& strs) {
        int rows = static_cast<int>(strs.size());
        int cols = static_cast<int>(strs[0].size());

        vector<int> dp(cols, 1);
        int maxKeep = 1;

        for (int i = 1; i < cols; ++i) {
            for (int j = 0; j < i; ++j) {
                bool validTransition = true;
                for (int r = 0; r < rows; ++r) {
                    if (strs[r][j] > strs[r][i]) {
                        validTransition = false;
                        break;
                    }
                }

                if (validTransition) {
                    dp[i] = max(dp[i], dp[j] + 1);
                }
            }
            maxKeep = max(maxKeep, dp[i]);
        }

        return cols - maxKeep;
    }
};
```

### 3. Detailed Dry Run

**Input:** `strs = {"babca", "bbazb"}` (`rows = 2, cols = 5`)

- `i = 0` (`"bb"`): `dp[0] = 1`.
- `i = 1` (`"ab"`): `j = 0` fails (`'b' > 'a'`), `dp[1] = 1`.
- `i = 2` (`"ba"`): `j = 0` fails (`'b' > 'a'`), `j = 1` fails (`'b' > 'a'`), `dp[2] = 1`.
- `i = 3` (`"cz"`): `j = 0, 1, 2` all succeed (`'b' <= 'c' && 'b' <= 'z'`, etc.) $\rightarrow$ `dp[3] = 2`.
- `i = 4` (`"ab"`): `j = 2` (`"ba" <= "ab"`? No, `'b' > 'a'`), `j = 1` (`"ab" <= "ab"`, succeeds!) $\rightarrow$ `dp[4] = 2`.
- `maxKeep = 2` $\rightarrow$ `cols - maxKeep = 5 - 2 = 3`.

### 4. Why This Works

Because `<=` is transitive across every row simultaneously, any valid chain of pairwise-compatible columns forms a globally sorted sub-matrix.

### 5. Important Edge Cases

- **Single column (`cols == 1`):** `maxKeep = 1`, returns `0`.
- **Strictly decreasing rows (`{"zyx", "wvu"}`):** `maxKeep = 1`, returns `cols - 1`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \cdot m^2)$ | $O(m^2)$ column pairs, each verified across $n$ rows (`n, m <= 100`). |
| **Space** | $O(m)$ | 1D LIS array `dp` of length `m`. |

> **Interview Pattern:** Vector-Dominance LIS (`all(col[j] <= col[i])`). Whenever minimizing deletions to make multiple sequences simultaneously sorted, run 1D LIS over columns with component-wise `<=` transitions.
