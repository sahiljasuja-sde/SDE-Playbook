---
title: Number of Digit One
order: 1105
difficulty: Hard
leetcode: https://leetcode.com/problems/number-of-digit-one/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, digit-dp, memoization, math]
subsection: "Dynamic Programming - Bitmask, Digit, and Advanced DP"
---

# LeetCode 233 — Number of Digit One

**LeetCode:** [Number of Digit One](https://leetcode.com/problems/number-of-digit-one/)

## Problem

Given an integer `n`, count *the total number of digit `1` appearing in all non-negative integers less than or equal to `n`*.

**Example:**
```text
Input:  n = 13
Output: 6
Explanation: Digit '1' appears 6 times across {1, 10, 11, 12, 13} (twice in 11).
```

---

## Optimal Approach: Occurrence-Counter Digit DP ($O(\log_{10}^2 N)$)

### 1. Core Intuition

Unlike counting *how many numbers* satisfy a predicate, here each generated number contributes **its total count of `'1'` digits** (`onesCount`). Carry `onesCount` directly inside the Digit DP state **`dfs(pos, onesCount, tight)`**:
- Notice that leading zeros (`d = 0`) never increment `onesCount`, so no separate `started` flag is needed!
- At base case `pos == upper.size()`, return `onesCount` (the exact weight of that constructed integer).
- At position `pos`, loop `d` from `0` to `limit = tight ? (upper[pos] - '0') : 9`:
  $$\text{totalOnes} \mathbin{+}= \text{dfs}\big(\text{pos} + 1,\; \text{onesCount} + \mathbb{I}(d == 1),\; \text{tight} \;\land\; (d == \text{limit})\big)$$

### 2. Optimal C++ Solution

```cpp
#include <cstring>
#include <string>
using namespace std;

class Solution {
    string upper;
    int memo[11][11][2];

    int dfs(int pos, int onesCount, bool tight) {
        if (pos == static_cast<int>(upper.size())) {
            return onesCount;
        }
        if (memo[pos][onesCount][tight] != -1) {
            return memo[pos][onesCount][tight];
        }

        int limit = tight ? (upper[pos] - '0') : 9;
        int totalOnes = 0;

        for (int d = 0; d <= limit; ++d) {
            int nextOnes = onesCount + (d == 1 ? 1 : 0);
            bool nextTight = tight && (d == limit);
            totalOnes += dfs(pos + 1, nextOnes, nextTight);
        }

        return memo[pos][onesCount][tight] = totalOnes;
    }

public:
    int countDigitOne(int n) {
        if (n <= 0) {
            return 0;
        }
        upper = to_string(n);
        memset(memo, -1, sizeof(memo));
        return dfs(0, 0, true);
    }
};
```

### 3. Detailed Dry Run

**Input:** `n = 13` (`upper = "13"`, `L = 2`)

- `pos = 0` (`limit = 1`):
  - `d = 0` (`onesCount = 0, tight = false`): `pos = 1` runs `d = 0..9` $\rightarrow$ only `d = 1` returns `1` (`"01"`).
  - `d = 1` (`onesCount = 1, tight = true`): `pos = 1` runs `d = 0..3`:
    - `d = 0` (`"10"`): returns `1`.
    - `d = 1` (`"11"`): returns `2`.
    - `d = 2` (`"12"`): returns `1`.
    - `d = 3` (`"13"`): returns `1`.
- Total = `1 + (1 + 2 + 1 + 1) = 6`.

**Final Output:** `6`

### 4. Why This Works

Returning `onesCount` at the leaves sums `onesCount(x)` over every integer `x in [0, n]` while memoizing identical `(pos, onesCount, false)` subtrees in $O(1)$ per lookup.

### 5. Important Edge Cases & Follow-Ups

- **`n == 0`:** Handled cleanly by `if (n <= 0) return 0`.
- **Follow-up — $O(\log_{10} N)$ Place-Value Decomposition:** Count `'1'`s independently at each power of ten $p = 1, 10, 100, \dots$ via `(n / (p * 10)) * p + min(max(n % (p * 10) - p + 1, 0), p)`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(\log_{10}^2 N \cdot 10)$ | $O(\log_{10}^2 N)$ `(pos, onesCount, tight)` states, each branching over at most 10 digits. |
| **Space** | $O(\log_{10}^2 N)$ | Fixed `11 x 11 x 2` memoization table ($N \le 10^9$). |

> **Interview Pattern:** Weighted-Leaf Digit DP (`dfs(pos, runningPropertyCount, tight)` returning `runningPropertyCount` at `pos == len`).
