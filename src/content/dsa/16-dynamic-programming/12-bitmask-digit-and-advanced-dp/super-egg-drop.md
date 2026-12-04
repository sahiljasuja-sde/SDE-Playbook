---
title: Super Egg Drop
order: 1106
difficulty: Hard
leetcode: https://leetcode.com/problems/super-egg-drop/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, state-inversion, math]
subsection: "Dynamic Programming - Bitmask, Digit, and Advanced DP"
---

# LeetCode 887 — Super Egg Drop

**LeetCode:** [Super Egg Drop](https://leetcode.com/problems/super-egg-drop/)

## Problem

You are given `k` identical eggs and you have access to a building with `n` floors labeled from `1` to `n`. You know that there exists a floor `f` where `0 <= f <= n` such that any egg dropped at a floor **higher** than `f` will **break**, and any egg dropped **at or below** floor `f` will **not break**. Each move, you may take an unbroken egg and drop it from any floor `x` (`1 <= x <= n`). Your goal is to know **with certainty** what the value of `f` is. Return *the **minimum number of moves** that you need to determine with certainty what the value of `f` is*.

**Example:**
```text
Input:  k = 2, n = 6
Output: 3
Explanation: Drop 1st egg at floor 3: if it breaks, test 1 then 2 (3 moves);
             if it survives, drop at floor 5: breaks -> test 4 (3 moves), survives -> test 6 (3 moves).
```

---

## Optimal Approach: Inverted-State ("Max Floors per Moves & Eggs") 1D DP ($O(k \log n)$)

### 1. Core Intuition

Standard DP `dp[e][f]` (minimum moves for `e` eggs and `f` floors) requires $O(k \cdot n^2)$ time (or $O(k \cdot n \log n)$ with binary search). **Invert the state and objective:**

Instead of asking *"How many moves do `e` eggs need for `n` floors?"*, ask:
> **"`dp[m][e]` = What is the MAXIMUM number of consecutive floors we can deterministically resolve using `e` eggs and `m` moves?"**

Suppose you have `e` eggs and `m` moves left, and you drop an egg on the optimal pivot floor:
- **Case 1 — The egg breaks:** You have `e - 1` eggs and `m - 1` moves remaining, which can resolve up to **`dp[m - 1][e - 1]` floors below** the drop floor.
- **Case 2 — The egg survives:** You keep `e` eggs and have `m - 1` moves remaining, which can resolve up to **`dp[m - 1][e]` floors above** the drop floor.
- **Total floors covered:** Floors below + current drop floor (`1`) + floors above:
  $$\text{dp}[m][e] = 1 + \text{dp}[m - 1][e - 1] + \text{dp}[m - 1][e]$$

Sweeping `e` **backward** from `k` down to `1` in a 1D vector `dp(k + 1, 0)` increments `moves` until `dp[k] >= n`!

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int superEggDrop(int k, int n) {
        // dp[e] = max floors checkable with `e` eggs in `moves` drops
        vector<int> dp(k + 1, 0);
        int moves = 0;

        while (dp[k] < n) {
            ++moves;
            for (int e = k; e >= 1; --e) {
                dp[e] = 1 + dp[e - 1] + dp[e];
            }
        }

        return moves;
    }
};
```

### 3. Detailed Dry Run

**Input:** `k = 2, n = 6`

- Init: `dp = {0, 0, 0}`, `moves = 0`.
- `moves = 1`:
  - `e = 2`: `dp[2] = 1 + dp[1] (0) + dp[2] (0) = 1`.
  - `e = 1`: `dp[1] = 1 + dp[0] (0) + dp[1] (0) = 1`.
  - `dp = {0, 1, 1}` (`dp[2] = 1 < 6`).
- `moves = 2`:
  - `e = 2`: `dp[2] = 1 + dp[1] (1) + dp[2] (1) = 3`.
  - `e = 1`: `dp[1] = 1 + dp[0] (0) + dp[1] (1) = 2`.
  - `dp = {0, 2, 3}` (`dp[2] = 3 < 6`).
- `moves = 3`:
  - `e = 2`: `dp[2] = 1 + dp[1] (2) + dp[2] (3) = 6`.
  - `e = 1`: `dp[1] = 1 + dp[0] (0) + dp[1] (2) = 3`.
  - `dp = {0, 3, 6}` (`dp[2] = 6 >= 6` $\rightarrow$ loop terminates!).
- Returns `moves = 3`.

**Final Output:** `3`

### 4. Why This Works

Notice `dp[m][e]` equals $\sum_{i=1}^{e} \binom{m}{i}$, which grows exponentially with `m` (reaching $2^m - 1$ once $e \ge m$), guaranteeing the outer `while (dp[k] < n)` loop executes at most $O(\log n)$ times for $k \ge \log_2 n$ and at most $n$ times when $k = 1$.

### 5. Important Edge Cases & Follow-Ups

- **`k == 1` (`k = 1, n = 5`):** `dp[1]` increments by `1` each move (`1, 2, 3, 4, 5`), returning `5` linear drops.
- **`n == 1` (`k = 10, n = 1`):** `moves = 1` sets `dp[10] = 1 >= 1`, returning `1`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(k \log n)$ | $O(\log n)$ moves (or $O(n)$ when $k = 1$) each updating $k$ egg counts in $O(1)$. |
| **Space** | $O(k)$ | Single 1D integer array `dp` of size `k + 1`. |

> **Interview Pattern:** State-Value Inversion DP (swap a large domain dimension `floors` with the small answer dimension `moves` whenever the inverse function is super-polynomial).
