---
title: Tallest Billboard
order: 1032
difficulty: Hard
leetcode: https://leetcode.com/problems/tallest-billboard/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, knapsack]
subsection: "Dynamic Programming - 0/1 Knapsack and Subset Sum"
---

# LeetCode 956 — Tallest Billboard

**LeetCode:** [Tallest Billboard](https://leetcode.com/problems/tallest-billboard/)

## Problem

You are installing a billboard and want it to have the largest height. The billboard will have two steel supports, one on each side, and each steel support must be an **equal height**. You are given a collection of `rods` that can be welded together. Return *the largest possible height of your billboard installation* (or `0` if you cannot support the billboard).

**Example:**
```text
Input:  rods = {1, 2, 3, 6}
Output: 6
Explanation: Weld {1, 2, 3} = 6 on the left support and {6} = 6 on the right support -> height 6.
```

---

## Optimal Approach: Height-Difference State 0/1 Knapsack ($O(\text{Sum})$ Space)

### 1. Core Intuition

Instead of tracking both support heights `(h1, h2)` separately, track **only their non-negative height difference `diff = |h1 - h2|`** and store `dp[diff]` = **maximum height of the shorter support** achievable for that difference (`-1` if unreachable, seeded with `dp[0] = 0`).

For each rod `r` in `rods`, snapshot `prev = dp` (enforcing 0/1 single-use per rod) and evaluate every reachable `diff` (`prev[diff] != -1`) with `shorter = prev[diff]`:
1. **Weld `r` onto the taller support:** Difference widens to `diff + r`; shorter support stays `shorter`:
   $$\text{dp}[\text{diff} + r] = \max(\text{dp}[\text{diff} + r],\; \text{shorter})$$
2. **Weld `r` onto the shorter support:** Difference shrinks to `|diff - r|`, and the new shorter support becomes `shorter + min(diff, r)` (whether `r` stays below the taller rod or overtakes it):
   $$\text{dp}[|\text{diff} - r|] = \max\big(\text{dp}[|\text{diff} - r|],\; \text{shorter} + \min(\text{diff}, r)\big)$$
3. **Discard `r`:** Already preserved in `dp` initialized from `prev`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <cstdlib>
#include <numeric>
#include <vector>
using namespace std;

class Solution {
public:
    int tallestBillboard(vector<int>& rods) {
        int totalSum = accumulate(rods.begin(), rods.end(), 0);
        vector<int> dp(totalSum + 1, -1);
        dp[0] = 0;

        for (int r : rods) {
            vector<int> prev = dp;
            for (int diff = 0; diff <= totalSum - r; ++diff) {
                if (prev[diff] < 0) {
                    continue;
                }
                int shorter = prev[diff];

                // 1. Add rod r to the taller support
                dp[diff + r] = max(dp[diff + r], shorter);

                // 2. Add rod r to the shorter support
                int newDiff = abs(diff - r);
                int newShorter = shorter + min(diff, r);
                dp[newDiff] = max(dp[newDiff], newShorter);
            }
        }

        return dp[0];
    }
};
```

### 3. Detailed Dry Run

**Input:** `rods = {1, 2, 3, 6}` (`totalSum = 12`)

- Init: `dp[0] = 0`.
- `r = 1`: `dp[0] = 0`, `dp[1] = 0`.
- `r = 2`:
  - From `diff = 0 (shorter = 0)`: `dp[2] = 0`.
  - From `diff = 1 (shorter = 0)`: `dp[3] = 0`, `dp[1] = max(0, 0 + 1) = 1`.
- `r = 3`:
  - From `diff = 3 (shorter = 0)`: `dp[0] = max(0, 0 + 3) = 3`.
  - From `diff = 2 (shorter = 0)`: `dp[5] = 0`, `dp[1] = 2`.
  - From `diff = 1 (shorter = 1)`: `dp[4] = 1`, `dp[2] = 2`.
- `r = 6`:
  - From `diff = 0 (shorter = 3)`: `dp[6] = 3`.
  - From `diff = 6` (none) / `diff = 5 (shorter = 0)`: `dp[1] = 5`.
  - Wait — from `r = 1, 2, 3`, `diff = 6` had `shorter = 0` (`{1,2,3}` vs `{}`), so `r = 6` on shorter gives `dp[0] = max(3, 0 + 6) = 6`!

**Final Output:** `6`

### 4. Why This Works

Any pair of disjoint subsets `(A, B)` with `sum(A) - sum(B) = diff` can be reconstructed from `diff` and `shorter = min(sum(A), sum(B))`, so maximizing `shorter` per `diff` preserves optimal substructure while cutting 2D `(h1, h2)` states down to 1D `diff`.

### 5. Important Edge Cases & Follow-Ups

- **Single rod (`rods = {5}`):** No equal-height pair possible, `dp[0]` stays `0`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \cdot \text{totalSum})$ | Iterates over reachable differences `0 .. totalSum` for each of the $n$ rods. |
| **Space** | $O(\text{totalSum})$ | Two 1D arrays (`dp`, `prev`) of size `totalSum + 1`. |

> **Interview Pattern:** Difference-Indexed 0/1 Knapsack (`dp[|h1 - h2|] = max(min(h1, h2))`). Standard technique when partitioning into two equal-sum subsets while allowing unused elements.
