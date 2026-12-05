---
title: Ones and Zeroes
order: 1030
difficulty: Medium
leetcode: https://leetcode.com/problems/ones-and-zeroes/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, knapsack, string]
subsection: "Dynamic Programming - 0/1 Knapsack and Subset Sum"
---

# LeetCode 474 — Ones and Zeroes

**LeetCode:** [Ones and Zeroes](https://leetcode.com/problems/ones-and-zeroes/)

## Problem

You are given an array of binary strings `strs` and two integers `m` and `n`. Return *the size of the largest subset of `strs` such that there are **at most** `m` `0`'s and `n` `1`'s in the subset*.

**Example:**
```text
Input:  strs = {"10", "0001", "111001", "1", "0"}, m = 5, n = 3
Output: 4
Explanation: Largest subset with <= 5 zeroes and <= 3 ones is {"10", "0001", "1", "0"} (size 4).
```

---

## Optimal Approach: Two-Capacity 0/1 Knapsack DP ($O(m \cdot n)$ Space)

### 1. Core Intuition

Each string `s` in `strs` is an indivisible 0/1 Knapsack item with **two weight dimensions** `(zeros, ones)` and **unit value `1`**. Maintain a 2D capacity table `dp[i][j]` representing the maximum subset size using at most `i` zeroes and `j` ones, sweeping **both** `i` and `j` backward so each string is picked at most once:
$$\text{dp}[i][j] = \max\big(\text{dp}[i][j],\; 1 + \text{dp}[i - \text{zeros}][j - \text{ones}]\big)$$

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

class Solution {
public:
    int findMaxForm(vector<string>& strs, int m, int n) {
        vector<vector<int>> dp(m + 1, vector<int>(n + 1, 0));

        for (const string& s : strs) {
            int zeros = static_cast<int>(count(s.begin(), s.end(), '0'));
            int ones = static_cast<int>(s.size()) - zeros;

            for (int i = m; i >= zeros; --i) {
                for (int j = n; j >= ones; --j) {
                    dp[i][j] = max(dp[i][j], 1 + dp[i - zeros][j - ones]);
                }
            }
        }

        return dp[m][n];
    }
};
```

### 3. Detailed Dry Run

**Input:** `strs = {"10", "0", "1"}`, `m = 1, n = 1`

- Init: `2 x 2` zero matrix `dp`.
- `"10"` (`zeros = 1, ones = 1`): `dp[1][1] = max(0, 1 + dp[0][0]) = 1`.
- `"0"` (`zeros = 1, ones = 0`): `dp[1][1] = max(1, 1 + dp[0][1]) = 1`, `dp[1][0] = 1`.
- `"1"` (`zeros = 0, ones = 1`): `dp[1][1] = max(1, 1 + dp[1][0]) = 2`, `dp[0][1] = 1`.
- Returns `dp[1][1] = 2`.

**Final Output:** `2`

### 4. Why This Works

Sweeping both `i` (`m -> zeros`) and `j` (`n -> ones`) in reverse guarantees `dp[i - zeros][j - ones]` reflects states prior to adding the current string `s`, compressing 3D `dp[idx][i][j]` into a 2D table.

### 5. Important Edge Cases & Follow-Ups

- **Single string exceeds budget (`zeros > m` or `ones > n`):** Inner loops `i >= zeros` / `j >= ones` skip cleanly without out-of-bounds access.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(L \cdot m \cdot n + \sum |s|)$ | Counts characters across all $L$ strings and updates an `(m + 1) x (n + 1)` grid per string. |
| **Space** | $O(m \cdot n)$ | Two-dimensional capacity array of size `(m + 1) x (n + 1)`. |

> **Interview Pattern:** Multi-Constraint 0/1 Knapsack (sweep *every* capacity dimension backward in nested loops).
