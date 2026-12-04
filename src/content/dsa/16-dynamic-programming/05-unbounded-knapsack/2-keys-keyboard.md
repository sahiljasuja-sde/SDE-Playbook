---
title: 2 Keys Keyboard
order: 1042
difficulty: Medium
leetcode: https://leetcode.com/problems/2-keys-keyboard/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, unbounded-knapsack, math]
subsection: "Dynamic Programming - Unbounded Knapsack"
---

# LeetCode 650 — 2 Keys Keyboard

**LeetCode:** [2 Keys Keyboard](https://leetcode.com/problems/2-keys-keyboard/)

## Problem

There is only one character `'A'` on the screen of a notepad. You can perform one of two operations on this notepad for each step:
- **Copy All:** You can copy all the characters present on the screen (a partial copy is not allowed).
- **Paste:** You can paste the characters which are copied last time.

Given an integer `n`, return *the minimum number of operations to get the character `'A'` exactly `n` times on the screen*.

**Example:**
```text
Input:  n = 3
Output: 3
Explanation: Initial 'A' -> Copy All (1) -> Paste 'AA' (2) -> Paste 'AAA' (3).
```

---

## Optimal Approach: Divisor-Transition Factorization DP ($O(n)$ Space / $O(\sqrt{n})$ Math)

### 1. Core Intuition

To reach `i` characters from a proper divisor `d` (`i % d == 0`), perform **1 Copy All** at length `d` followed by **`(i / d) - 1` Pastes**, costing `1 + (i / d - 1) = i / d` total operations:
$$\text{dp}[i] = \min_{d \mid i,\; d < i} \left(\text{dp}[d] + \frac{i}{d}\right), \quad \text{dp}[1] = 0$$
Because splitting a composite multiplier `p * q` into two Copy-Paste stages costs `p + q <= p * q` operations (for all $p, q \ge 2$), the optimal transition always divides `i` by its **smallest prime factor `d`**, setting `dp[i] = dp[i / d] + d`!

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int minSteps(int n) {
        vector<int> dp(n + 1, 0);

        for (int i = 2; i <= n; ++i) {
            dp[i] = i; // Worst case: prime i requires 1 Copy + (i - 1) Pastes = i steps
            for (int d = 2; d * d <= i; ++d) {
                if (i % d == 0) {
                    dp[i] = dp[i / d] + d;
                    break;
                }
            }
        }

        return dp[n];
    }
};
```

### 3. Detailed Dry Run

**Input:** `n = 6`

- `dp[1] = 0`.
- `i = 2`: prime $\rightarrow$ `dp[2] = 2`.
- `i = 3`: prime $\rightarrow$ `dp[3] = 3`.
- `i = 4`: smallest divisor `d = 2` $\rightarrow$ `dp[4] = dp[2] + 2 = 4`.
- `i = 5`: prime $\rightarrow$ `dp[5] = 5`.
- `i = 6`: smallest divisor `d = 2` $\rightarrow$ `dp[6] = dp[3] + 2 = 3 + 2 = 5`.

**Final Output:** `5`

### 4. Why This Works

Any sequence of `Copy All` + `Paste` bursts multiplies the screen length by factors $k_1, k_2, \dots, k_m$ with $\prod k_j = n$ and total operations $\sum k_j$; since $p + q \le p \cdot q$ for integers $p, q \ge 2$, the minimum operation count equals the sum of prime factors of `n`.

### 5. Important Edge Cases & Follow-Ups

- **`n == 1`:** Already has 1 `'A'` on screen; loop skips and returns `0`.
- **Follow-up — $O(\sqrt{n})$ Time and $O(1)$ Space:** Sum the prime factors of `n` directly (`for (int d = 2; d * d <= n; ++d) while (n % d == 0) { ans += d; n /= d; } if (n > 1) ans += n;`).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \sqrt{n})$ | Checks divisors up to $\sqrt{i}$ for `i = 2 .. n` (reducible to $O(\sqrt{n})$ via direct prime factorization). |
| **Space** | $O(n)$ | 1D DP array of size `n + 1` (reducible to $O(1)$ via prime factor summation). |

> **Interview Pattern:** Multiplicative Unbounded Factorization DP (`dp[i] = dp[i / smallestPrimeFactor] + smallestPrimeFactor`).
