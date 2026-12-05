---
title: Strange Printer
order: 1078
difficulty: Hard
leetcode: https://leetcode.com/problems/strange-printer/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, interval-dp, string]
subsection: "Dynamic Programming - Interval and Matrix Chain DP"
---

# LeetCode 664 — Strange Printer

**LeetCode:** [Strange Printer](https://leetcode.com/problems/strange-printer/)

## Problem

A specialized printer operates under two rules:
1. Each turn prints a single repeated character across any contiguous range of positions.
2. Each new turn may overwrite previously printed characters within its chosen range.

Given a target string `s`, return the minimum number of turns required for the printer to produce `s`.

**Example:**
```text
Input:  s = "aba"
Output: 2
Explanation: Turn 1 prints "aaa", then Turn 2 overwrites the middle character with 'b' -> "aba".
```

---

## Optimal Approach: Run-Length Deduplication + Endpoint-Match Interval DP ($O(n^3)$)

### 1. Core Intuition

Consecutive identical characters (such as `"aaabbb"`) can always be printed together in the exact same turn as `"ab"`, so first deduplicate adjacent equal characters (`s.erase(unique(s.begin(), s.end()), s.end())`).

Let `dp[l][r]` be the minimum turns to print `s[l .. r]` (`dp[l][l] = 1`):
1. **Baseline:** Print `s[l .. r - 1]` and print `s[r]` on a separate turn: `dp[l][r] = dp[l][r - 1] + 1`.
2. **Matching-character stroke extension:** Whenever `s[k] == s[r]` for some `l <= k < r`, the single brush stroke that printed `s[k]` can extend all the way across `[k, r]` in the same turn, saving `1` turn and splitting the interval into `[l, k]` and `[k + 1, r - 1]`:
   $$\text{dp}[l][r] = \min_{l \le k < r,\; s[k] == s[r]} \Big(\text{dp}[l][k] + \text{dp}[k + 1][r - 1]\Big)$$
   (where `dp[k + 1][r - 1] = 0` when `k + 1 > r - 1`).

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

class Solution {
public:
    int strangePrinter(string s) {
        // Compress consecutive duplicate characters (e.g., "aaabbb" -> "ab")
        s.erase(unique(s.begin(), s.end()), s.end());
        int n = static_cast<int>(s.size());

        vector<vector<int>> dp(n, vector<int>(n, 0));
        for (int i = 0; i < n; ++i) {
            dp[i][i] = 1;
        }

        for (int len = 2; len <= n; ++len) {
            for (int l = 0; l + len <= n; ++l) {
                int r = l + len - 1;
                dp[l][r] = dp[l][r - 1] + 1;

                for (int k = l; k < r; ++k) {
                    if (s[k] == s[r]) {
                        int middleTurns = (k + 1 <= r - 1) ? dp[k + 1][r - 1] : 0;
                        dp[l][r] = min(dp[l][r], dp[l][k] + middleTurns);
                    }
                }
            }
        }

        return dp[0][n - 1];
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "aaabbb"` $\rightarrow$ compressed `s = "ab"` (`n = 2`)

- Init: `dp[0][0] = 1, dp[1][1] = 1`.
- `len = 2` (`l = 0, r = 1`): `'a' != 'b'` $\rightarrow$ `dp[0][1] = dp[0][0] + 1 = 2`.

**Input 2:** `s = "aba"` (`n = 3`)

- `len = 2`: `dp[0][1] = 2`, `dp[1][2] = 2`.
- `len = 3` (`l = 0, r = 2`):
  - Baseline: `dp[0][1] + 1 = 3`.
  - `k = 0` (`s[0] == s[2] == 'a'`): `dp[0][0] + dp[1][1] = 1 + 1 = 2`.
- Returns `dp[0][2] = 2`.

**Final Output:** `2`

### 4. Why This Works

In any optimal print schedule for `s[l .. r]`, either `s[r]` is printed by its own dedicated final stroke (`dp[l][r - 1] + 1`), or `s[r]` shares its underlying base stroke with some earlier matching index `k < r`, isolating `s[k + 1 .. r - 1]` to be painted strictly on top of that stroke.

### 5. Important Edge Cases & Follow-Ups

- **Single repeated character (`s = "zzzzz"`):** `unique` compresses `s` to `"z"` (`n = 1`), immediately returning `1`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n^3)$ | $O(n^2)$ substring intervals each checking up to $O(n)$ matching split indices `k`. |
| **Space** | $O(n^2)$ | Stores the `n x n` interval table `dp` on the deduplicated string. |

> **Interview Pattern:** Same-Character Stroke Merging (`if (s[k] == s[r]) dp[l][r] = min(dp[l][r], dp[l][k] + dp[k + 1][r - 1])`).
