---
title: Form Largest Integer With Digits That Add up to Target
order: 1043
difficulty: Hard
leetcode: https://leetcode.com/problems/form-largest-integer-with-digits-that-add-up-to-target/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, unbounded-knapsack, string]
subsection: "Dynamic Programming - Unbounded Knapsack"
---

# LeetCode 1449 — Form Largest Integer With Digits That Add up to Target

**LeetCode:** [Form Largest Integer With Digits That Add up to Target](https://leetcode.com/problems/form-largest-integer-with-digits-that-add-up-to-target/)

## Problem

Given an array of integers `cost` of length `9` (where `cost[i]` is the cost of painting digit `i + 1`) and an integer `target`, return *the **largest** integer you can paint under the following rules*:
- The cost of painting a digit `(i + 1)` is given by `cost[i]` (**0-indexed**).
- The total cost used must be equal to `target`.
- The integer does not have `0` digits.

Since the answer may be very large, return it as a string. If there is no way to paint any integer given the condition, return `"0"`.

**Example:**
```text
Input:  cost = {4, 3, 2, 5, 6, 7, 2, 5, 5}, target = 9
Output: "7772"
Explanation: Digit 7 costs 2 (x3 = 6) and digit 2 costs 3 -> total cost 9, maximum 4-digit number "7772".
```

---

## Optimal Approach: Max-Length Unbounded Knapsack + Greedy MSB Reconstruction ($O(\text{Target})$ Space)

### 1. Core Intuition

Instead of storing strings in every DP state (which incurs $O(\text{target}^2)$ string copies and comparisons), separate **length maximization** from **digit ordering**:
1. **Stage 1 — Max Digit Count DP (`O(target)`):** Compute `dp[w]` = **maximum number of digits** purchasable with exact cost `w` (`dp[0] = 0`, initialized to `-1e9`):
   $$\text{dp}[w] = \max_{0 \le d < 9,\; w \ge \text{cost}[d]} \big(1 + \text{dp}[w - \text{cost}[d]]\big)$$
   If `dp[target] < 0`, no exact combination exists $\rightarrow$ return `"0"`.
2. **Stage 2 — Greedy Most-Significant-Digit Reconstruction:** Because any $L$-digit number is strictly larger than any $(L - 1)$-digit number, and among $L$-digit numbers placing the largest possible digit (`9` down to `1`) at the leftmost slot is optimal, iterate `d` from `8` down to `0` and greedily append digit `'1' + d` while `rem >= cost[d] && dp[rem] == dp[rem - cost[d]] + 1`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

class Solution {
public:
    string largestNumber(vector<int>& cost, int target) {
        const int NEG_INF = -1e9;
        vector<int> dp(target + 1, NEG_INF);
        dp[0] = 0;

        for (int w = 1; w <= target; ++w) {
            for (int d = 0; d < 9; ++d) {
                if (w >= cost[d]) {
                    dp[w] = max(dp[w], 1 + dp[w - cost[d]]);
                }
            }
        }

        if (dp[target] < 0) {
            return "0";
        }

        string result;
        result.reserve(dp[target]);
        int rem = target;

        for (int d = 8; d >= 0; --d) {
            while (rem >= cost[d] && dp[rem] == dp[rem - cost[d]] + 1) {
                result.push_back(static_cast<char>('1' + d));
                rem -= cost[d];
            }
        }

        return result;
    }
};
```

### 3. Detailed Dry Run

**Input:** `cost = {4, 3, 2, 5, 6, 7, 2, 5, 5}`, `target = 9`

- **Stage 1 (`dp[w]` max digit count):**
  - `dp[0] = 0`, `dp[2] = 1` (digit 7), `dp[3] = 1` (digit 2), `dp[4] = 2` (`7,7`), `dp[5] = 2` (`7,2`), `dp[6] = 3` (`7,7,7`), `dp[7] = 3` (`7,7,2`), `dp[8] = 4` (`7,7,7,7`), `dp[9] = 4` (`7,7,7,2`).
- **Stage 2 (greedy `d = 8` down to `0`, `rem = 9`):**
  - `d = 8..7`: `dp[9] == 4 != dp[4] + 1 (3)`.
  - `d = 6` (digit `'7'`, cost `2`):
    - `dp[9] (4) == dp[7] + 1 (4)` $\rightarrow$ append `'7'`, `rem = 7`.
    - `dp[7] (3) == dp[5] + 1 (3)` $\rightarrow$ append `'7'`, `rem = 5`.
    - `dp[5] (2) == dp[3] + 1 (2)` $\rightarrow$ append `'7'`, `rem = 3`.
    - `dp[3] (1) != dp[1] + 1` (`-1e9`).
  - `d = 1` (digit `'2'`, cost `3`):
    - `dp[3] (1) == dp[0] + 1 (1)` $\rightarrow$ append `'2'`, `rem = 0`.
- Result = `"7772"`.

**Final Output:** `"7772"`

### 4. Why This Works

Replacing string comparisons with integer length maximization (`dp[w]`) preserves exact lexicographical optimality because digit count is the primary comparator of positive integers, and greedy `d = 8 -> 0` reconstruction always picks the largest valid leading digit that maintains maximum remaining length.

### 5. Important Edge Cases & Follow-Ups

- **Duplicate costs (`cost[6] == cost[2] == 2`):** Scanning `d` from `8` down to `0` automatically prefers the higher digit `'7'` over `'3'` when both achieve `dp[rem] == dp[rem - cost[d]] + 1`.
- **Unreachable target (`cost = {2, 2, ...}, target = 5`):** `dp[5] < 0`, returning `"0"`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(\text{target})$ | $9 \cdot \text{target}$ integer transitions plus $O(\text{target})$ greedy path reconstruction. |
| **Space** | $O(\text{target})$ | Stores only a 1D integer length array of size `target + 1` instead of $O(\text{target}^2)$ strings. |

> **Interview Pattern:** Two-Phase DP + Greedy Backtrack (`maxLength` DP first, then greedily reconstruct from largest digit `9 -> 1` via `dp[rem] == dp[rem - cost[d]] + 1`).
