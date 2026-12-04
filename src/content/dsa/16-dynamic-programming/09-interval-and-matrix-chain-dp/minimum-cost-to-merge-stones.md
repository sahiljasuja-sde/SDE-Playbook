---
title: Minimum Cost to Merge Stones
order: 1080
difficulty: Hard
leetcode: https://leetcode.com/problems/minimum-cost-to-merge-stones/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, interval-dp, prefix-sum]
subsection: "Dynamic Programming - Interval and Matrix Chain DP"
---

# LeetCode 1000 — Minimum Cost to Merge Stones

**LeetCode:** [Minimum Cost to Merge Stones](https://leetcode.com/problems/minimum-cost-to-merge-stones/)

## Problem

There are `n` piles of stones arranged in a row, where `stones[i]` is the count of stones in the $i$-th pile. A single move merges **exactly `k` consecutive piles** into one pile, costing the total number of stones across those `k` piles. Find the minimum total cost required to combine all `n` piles into a single pile, or return `-1` if it is impossible.

**Example:**
```text
Input:  stones = {3, 2, 4, 1}, k = 2
Output: 20
Explanation: Merge {3, 2} (cost 5) -> {5, 4, 1}; merge {4, 1} (cost 5) -> {5, 5};
             merge {5, 5} (cost 10) -> total cost = 5 + 5 + 10 = 20.
```

---

## Optimal Approach: Step-`(k - 1)` 2D Interval Reduction DP ($O(n^3 / k)$)

### 1. Core Intuition

1. **Feasibility Check:** Every merge replaces `k` piles with `1` pile, reducing total pile count by **`k - 1`**. Starting from `n` piles, reaching `1` pile requires `(n - 1)` net pile reductions—possible **if and only if `(n - 1) % (k - 1) == 0`**.
2. **2D State Compression (`dp[l][r]`):** Instead of a 3D state `dp[l][r][piles]`, observe that any range `[l, r]` of length `len = r - l + 1` always reduces as far as possible into `((len - 1) % (k - 1)) + 1` residual piles!
   - Step split point `m` in increments of **`k - 1`** (`m = l; m < r; m += k - 1`) so the left sub-range `[l, m]` (length `m - l + 1`, where `(m - l) % (k - 1) == 0`) is guaranteed to collapse into **1 single pile**:
     $$\text{dp}[l][r] = \min_{\substack{l \le m < r \\ (m - l) \equiv 0 \pmod{k - 1}}} \big(\text{dp}[l][m] + \text{dp}[m + 1][r]\big)$$
   - Whenever `(r - l) % (k - 1) == 0`, the `1` left pile plus `k - 1` right piles form `k` piles that merge into **1 final pile**, adding `prefixSum[r + 1] - prefixSum[l]`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int mergeStones(vector<int>& stones, int k) {
        int n = static_cast<int>(stones.size());
        if ((n - 1) % (k - 1) != 0) {
            return -1;
        }

        vector<int> prefix(n + 1, 0);
        for (int i = 0; i < n; ++i) {
            prefix[i + 1] = prefix[i] + stones[i];
        }

        const int INF = 1e9;
        vector<vector<int>> dp(n, vector<int>(n, 0));

        for (int len = 2; len <= n; ++len) {
            for (int l = 0; l + len <= n; ++l) {
                int r = l + len - 1;
                dp[l][r] = INF;

                for (int m = l; m < r; m += k - 1) {
                    dp[l][r] = min(dp[l][r], dp[l][m] + dp[m + 1][r]);
                }

                if ((r - l) % (k - 1) == 0) {
                    dp[l][r] += prefix[r + 1] - prefix[l];
                }
            }
        }

        return dp[0][n - 1];
    }
};
```

### 3. Detailed Dry Run

**Input:** `stones = {3, 5, 1, 2, 6}, k = 3` (`n = 5`, `(5 - 1) % 2 == 0` valid)

- `prefix = {0, 3, 8, 9, 11, 17}`.
- `len = 2` (`(r - l) % 2 != 0`, no merge penalty added): `dp[l][l + 1] = 0`.
- `len = 3` (`(r - l) % 2 == 0`, merges into 1 pile):
  - `dp[0][2] = 0 + (9 - 0) = 9` (`{3, 5, 1}`).
  - `dp[1][3] = 0 + (11 - 3) = 8` (`{5, 1, 2}`).
  - `dp[2][4] = 0 + (17 - 8) = 9` (`{1, 2, 6}`).
- `len = 4`:
  - `dp[0][3] = min(dp[0][0] + dp[1][3], dp[0][2] + dp[3][3]) = min(8, 9) = 8`.
  - `dp[1][4] = min(dp[1][1] + dp[2][4], dp[1][3] + dp[4][4]) = min(9, 8) = 8`.
- `len = 5` (`l = 0, r = 4`):
  - `m = 0`: `dp[0][0] + dp[1][4] = 0 + 8 = 8`.
  - `m = 2`: `dp[0][2] + dp[3][4] = 9 + 0 = 9`.
  - Add `prefix[5] - prefix[0] = 17` $\rightarrow$ `dp[0][4] = 8 + 17 = 25`.

**Final Output:** `25`

### 4. Why This Works

Stepping `m` by `k - 1` guarantees every optimal $k$-ary merge tree is decomposed into its leftmost child (collapsed to `1` pile on `[l, m]`) and remaining `k - 1` children (collapsed to `k - 1` piles on `[m + 1, r]`), cutting 3D $O(n^3 k)$ DP down to 2D $O(n^3 / k)$.

### 5. Important Edge Cases & Follow-Ups

- **`n == 1`:** `(1 - 1) % (k - 1) == 0`, returns `dp[0][0] = 0`.
- **Impossible pile count (`stones = {3, 2, 4, 1}, k = 3`):** `(4 - 1) % 2 != 0` immediately returns `-1`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n^3 / k)$ | $O(n^2)$ intervals each iterating `m` in steps of `k - 1`. |
| **Space** | $O(n^2)$ | Stores the `n x n` interval table `dp` and $O(n)$ prefix sums. |

> **Interview Pattern:** Modulo-Step Interval Reduction (`m += k - 1`, add range sum iff `(r - l) % (k - 1) == 0`). Eliminates the 3rd "number of piles" dimension in $k$-way merge DP.
