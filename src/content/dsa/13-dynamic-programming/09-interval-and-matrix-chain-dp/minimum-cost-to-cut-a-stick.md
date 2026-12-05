---
title: Minimum Cost to Cut a Stick
order: 1076
difficulty: Hard
leetcode: https://leetcode.com/problems/minimum-cost-to-cut-a-stick/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, interval-dp, sorting]
subsection: "Dynamic Programming - Interval and Matrix Chain DP"
---

# LeetCode 1547 — Minimum Cost to Cut a Stick

**LeetCode:** [Minimum Cost to Cut a Stick](https://leetcode.com/problems/minimum-cost-to-cut-a-stick/)

## Problem

You have a wooden rod of total length `n` spanning coordinates `0` to `n`, along with an array `cuts` of distinct positions where the rod must be severed. Performing a cut costs an amount equal to the current length of the segment being divided, splitting it into two shorter pieces. Find the minimum total cost achievable by ordering the cuts optimally.

**Example:**
```text
Input:  n = 7, cuts = {1, 3, 4, 5}
Output: 16
Explanation: Cut at 3 (cost 7), then cut [0, 3] at 1 (cost 3), cut [3, 7] at 5 (cost 4),
             and cut [3, 5] at 4 (cost 2) -> total cost = 7 + 3 + 4 + 2 = 16.
```

---

## Optimal Approach: Sorted-Endpoint Segment Interval DP ($O(C^3)$)

### 1. Core Intuition

Even though `n` can be up to $10^6$, the number of cuts $C = \text{cuts.size()}$ is at most `100`. Insert the two outer stick endpoints `0` and `n` into `cuts` and sort ascending (`m = cuts.size()`):
- Let `dp[l][r]` be the minimum cost to execute every required cut strictly inside the segment `(cuts[l], cuts[r])` (`0` when `r == l + 1`).
- Choosing cut `k` (`l < k < r`) as the **first** cut made on segment `[cuts[l], cuts[r]]` incurs fixed cost `cuts[r] - cuts[l]` and splits the stick into two independent sub-segments `(cuts[l], cuts[k])` and `(cuts[k], cuts[r])`:
  $$\text{dp}[l][r] = (\text{cuts}[r] - \text{cuts}[l]) + \min_{l < k < r} \big(\text{dp}[l][k] + \text{dp}[k][r]\big)$$

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

class Solution {
public:
    int minCost(int n, vector<int>& cuts) {
        cuts.push_back(0);
        cuts.push_back(n);
        sort(cuts.begin(), cuts.end());

        int m = static_cast<int>(cuts.size());
        vector<vector<int>> dp(m, vector<int>(m, 0));

        for (int len = 2; len < m; ++len) {
            for (int l = 0; l + len < m; ++l) {
                int r = l + len;
                int segLen = cuts[r] - cuts[l];
                int bestSplit = INT_MAX;

                for (int k = l + 1; k < r; ++k) {
                    bestSplit = min(bestSplit, dp[l][k] + dp[k][r]);
                }
                dp[l][r] = segLen + bestSplit;
            }
        }

        return dp[0][m - 1];
    }
};
```

### 3. Detailed Dry Run

**Input:** `n = 7, cuts = {1, 3, 4, 5}` $\rightarrow$ sorted `cuts = {0, 1, 3, 4, 5, 7}` (`m = 6`)

- `len = 2` (1 interior cut):
  - `dp[0][2] = 3 - 0 = 3`, `dp[1][3] = 4 - 1 = 3`, `dp[2][4] = 5 - 3 = 2`, `dp[3][5] = 7 - 4 = 3`.
- `len = 3`:
  - `dp[0][3] = 4 + min(dp[1][3], dp[0][2]) = 4 + 3 = 7`.
  - `dp[2][5] = 4 + min(dp[3][5], dp[2][4]) = 4 + 2 = 6` (cut at `5` first, then `4`).
- `len = 4`:
  - `dp[1][5] = 6 + min(dp[2][5], dp[1][3] + dp[3][5], dp[1][4]) = 6 + 6 = 12`.
- `len = 5` (`l = 0, r = 5`):
  - `k = 2` (`cuts[2] = 3`): `7 + dp[0][2] (3) + dp[2][5] (6) = 16`.

**Final Output:** `16`

### 4. Why This Works

Indexing DP states by **cut rank `0 .. m - 1`** rather than coordinate `0 .. n` compresses a sparse coordinate space of $10^6$ down to a compact $102 \times 102$ table.

### 5. Important Edge Cases & Follow-Ups

- **Single cut (`n = 10, cuts = {4}`):** `cuts = {0, 4, 10}`, `dp[0][2] = 10 - 0 = 10`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(C^3)$ | $O(C \log C)$ sort followed by $O(C^3)$ interval split transitions where $C = \text{cuts.size()}$. |
| **Space** | $O(C^2)$ | Stores the `(C + 2) x (C + 2)` DP table. |

> **Interview Pattern:** Coordinate-Compressed Interval DP (prepend `0`, append `n`, sort `cuts`, and run interval DP on cut indices).
