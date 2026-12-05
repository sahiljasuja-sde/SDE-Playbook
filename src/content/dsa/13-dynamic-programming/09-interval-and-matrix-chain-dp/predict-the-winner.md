---
title: Predict the Winner
order: 1082
difficulty: Medium
leetcode: https://leetcode.com/problems/predict-the-winner/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, interval-dp, game-theory]
subsection: "Dynamic Programming - Interval and Matrix Chain DP"
---

# LeetCode 486 — Predict the Winner

**LeetCode:** [Predict the Winner](https://leetcode.com/problems/predict-the-winner/)

## Problem

Two players take turns removing either the first or last number from an integer array `nums` and adding it to their personal score until the array is empty. Player 1 moves first, and both players play optimally. Return `true` if Player 1 can guarantee finishing with a score greater than or equal to Player 2's score, and `false` otherwise.

**Example:**
```text
Input:  nums = {1, 5, 233, 7}
Output: true
Explanation: Player 1 picks 1; whether Player 2 picks 5 or 7, Player 1 claims 233
             and finishes with at least 234 vs 12.
```

---

## Optimal Approach: Zero-Sum Score-Differential Rolling 1D DP ($O(n)$ Space)

### 1. Core Intuition

Instead of tracking two separate scores `(score1, score2)`, track **only the active player's net score advantage** `dp[l][r] = currentPlayerScore - opponentScore` on subarray `nums[l .. r]`:
- **Base case:** `dp[l][l] = nums[l]`.
- **Transition:** Picking `nums[l]` gains `+nums[l]` and hands `[l + 1, r]` to the opponent (whose advantage `dp[l + 1][r]` subtracts from yours), and symmetrically for `nums[r]`:
  $$\text{dp}[l][r] = \max\big(\text{nums}[l] - \text{dp}[l + 1][r],\; \text{nums}[r] - \text{dp}[l][r - 1]\big)$$
- Iterating `l` from `n - 2` down to `0` and `r` from `l + 1` to `n - 1` compresses the table into a single 1D vector `dp(n)` where `dp[r]` holds `dp[l + 1][r]` before update and `dp[r - 1]` holds `dp[l][r - 1]`! Player 1 wins or ties iff `dp[n - 1] >= 0`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    bool predictTheWinner(vector<int>& nums) {
        int n = static_cast<int>(nums.size());
        if (n % 2 == 0) {
            return true; // Even-length array: Player 1 can always control all even or all odd indices
        }

        vector<int> dp = nums;
        for (int l = n - 2; l >= 0; --l) {
            for (int r = l + 1; r < n; ++r) {
                dp[r] = max(nums[l] - dp[r], nums[r] - dp[r - 1]);
            }
        }

        return dp[n - 1] >= 0;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 5, 2}` (`n = 3`)

- Init: `dp = {1, 5, 2}`.
- `l = 1`:
  - `r = 2` (`{5, 2}`): `dp[2] = max(5 - dp[2] (2), 2 - dp[1] (5)) = max(3, -3) = 3`.
- `l = 0`:
  - `r = 1` (`{1, 5}`): `dp[1] = max(1 - dp[1] (5), 5 - dp[0] (1)) = max(-4, 4) = 4`.
  - `r = 2` (`{1, 5, 2}`): `dp[2] = max(1 - dp[2] (3), 2 - dp[1] (4)) = max(-2, -2) = -2`.
- `dp[2] = -2 < 0` $\rightarrow$ returns `false`.

**Final Output:** `false`

### 4. Why This Works

Because total points equal `sum(nums)`, `score1 - score2 >= 0` is strictly equivalent to `score1 >= score2`. Moreover, on any even-length array (`n % 2 == 0`), Player 1 can force taking either all even-indexed or all odd-indexed elements, guaranteeing at least half the total sum in $O(1)$ time!

### 5. Important Edge Cases & Follow-Ups

- **Single element (`nums = {0}`):** `dp[0] = 0 >= 0`, returns `true`.
- **Exact tie (`nums = {1, 1}`):** `dp[1] = 0 >= 0`, returns `true` (ties go to Player 1).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n^2)$ | Evaluates $\binom{n}{2}$ intervals on odd `n` ($O(1)$ shortcut on even `n`). |
| **Space** | $O(n)$ | Single 1D rolling interval vector of size `n`. |

> **Interview Pattern:** Zero-Sum Game Differential DP (`dp[l][r] = max(nums[l] - dp[l + 1][r], nums[r] - dp[l][r - 1])`; win/tie iff `dp[0][n - 1] >= 0`).
