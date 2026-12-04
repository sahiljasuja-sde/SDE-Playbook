---
title: Counting Bits
order: 153
subsection: "Bit Manipulation"
difficulty: Easy
leetcode: https://leetcode.com/problems/counting-bits/
tags: [dsa, cpp, faang-160, bit-manipulation, dynamic-programming]
---

# LeetCode 338 — Counting Bits

**LeetCode:** [Counting Bits](https://leetcode.com/problems/counting-bits/)

## Problem

Given an integer `n`, return an array `ans` of length `n + 1` such that for each `i` (`0 <= i <= n`), `ans[i]` is the **number of `1`s** in the binary representation of `i`. Can you do it in linear time **$O(n)$** and a single pass without built-in popcount functions?

**Example:**
```text
Input:  n = 5
Output: {0, 1, 1, 2, 1, 2}
Explanation: dp[i] = dp[i & (i - 1)] + 1 reuses the already-computed popcount of i with its lowest set bit removed.
```

---

## Optimal Approach: Lowest-Set-Bit Removal Bitwise DP ($O(n)$)

### 1. Core Intuition

For any positive integer `i >= 1`, clearing its rightmost `1` bit produces `i & (i - 1)`, which is strictly smaller than `i` (`0 <= (i & (i - 1)) < i`) and has **exact popcount `dp[i] - 1`**:
$$\text{dp}[i] = \text{dp}[i \mathbin{\&} (i - 1)] + 1, \quad \text{dp}[0] = 0$$
*(Equivalently, right-shifting off the LSB gives $\text{dp}[i] = \text{dp}[i \gg 1] + (i \mathbin{\&} 1)$.)*

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> countBits(int n) {
        vector<int> dp(n + 1, 0);

        for (int i = 1; i <= n; ++i) {
            dp[i] = dp[i & (i - 1)] + 1;
        }

        return dp;
    }
};
```

### 3. Detailed Dry Run

**Input:** `n = 5`

- `dp[0] = 0`
- `i = 1 (001_2)`: `dp[1 & 0] + 1 = dp[0] + 1 = 1`
- `i = 2 (010_2)`: `dp[2 & 1] + 1 = dp[0] + 1 = 1`
- `i = 3 (011_2)`: `dp[3 & 2] + 1 = dp[2] + 1 = 2`
- `i = 4 (100_2)`: `dp[4 & 3] + 1 = dp[0] + 1 = 1`
- `i = 5 (101_2)`: `dp[5 & 4] + 1 = dp[4] + 1 = 2`

**Final Output:** `{0, 1, 1, 2, 1, 2}`

### 4. Why This Works

Because `i & (i - 1) < i` always holds for `i >= 1`, `dp[i & (i - 1)]` is guaranteed to be finalized earlier in the left-to-right loop, computing each entry in $O(1)$ time.

### 5. Important Edge Cases & Follow-Ups

- **`n == 0`:** Loop runs 0 times and returns `{0}`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass executing one bitwise AND and addition per integer. |
| **Space** | $O(1)$ | Constant auxiliary memory beyond the required output vector `dp` of size `n + 1`. |

> **Interview Pattern:** Bit-Transition Prefix DP (`dp[i] = dp[i & (i - 1)] + 1` or `dp[i >> 1] + (i & 1)`).
