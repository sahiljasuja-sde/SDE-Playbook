---
title: Burst Balloons
order: 122
subsection: "Dynamic Programming"
difficulty: Hard
leetcode: https://leetcode.com/problems/burst-balloons/
tags: [dsa, cpp, faang-160, dynamic-programming, interval-dp, arrays]
---

# LeetCode 312 — Burst Balloons

**LeetCode:** [Burst Balloons](https://leetcode.com/problems/burst-balloons/)

## Problem

You are given `n` balloons, indexed from `0` to `n - 1`. Each balloon is painted with a number on it represented by an array `nums`. If you burst the $i$-th balloon, you will get `nums[i - 1] * nums[i] * nums[i + 1]` coins (treating out-of-bounds indices `-1` and `n` as having value `1`). Return the **maximum coins** you can collect by bursting the balloons wisely.

**Example:**
```text
Input:  nums = {3, 1, 5, 8}
Output: 167
Explanation: Bursting in order 1 -> 5 -> 3 -> 8 yields 3*1*5 + 3*5*8 + 1*3*8 + 1*8*1 = 167 coins.
```

---

## Optimal Approach: Reverse-Perspective Interval DP ("Last Balloon Burst")

### 1. Core Intuition

Thinking forward ("which balloon do I burst *first*?") couples the left and right subproblems because bursting balloon `k` first makes `k - 1` and `k + 1` newly adjacent! Instead, **reverse the timeline** and ask: *"Which balloon `k` is burst **LAST** inside the open interval `(left, right)`?"*

1. Pad `vals` with sentinel `1`s at both ends: `vals = {1, nums[0], ..., nums[n - 1], 1}` (size `m = n + 2`).
2. Let `dp[left][right]` be the maximum coins obtainable from bursting **all balloons strictly inside the open interval `(left, right)`**, assuming `vals[left]` and `vals[right]` remain unburst until after everything inside `(left, right)` is gone.
3. Because `k` (`left < k < right`) is the **very last** balloon remaining inside `(left, right)`, its immediate neighbors when it bursts are guaranteed to be `vals[left]` and `vals[right]`, decoupling `(left, k)` and `(k, right)` completely:
   $$\text{dp}[\text{left}][\text{right}] = \max_{\text{left} < k < \text{right}} \Big(\text{vals}[\text{left}] \cdot \text{vals}[k] \cdot \text{vals}[\text{right}] + \text{dp}[\text{left}][k] + \text{dp}[k][\text{right}]\Big)$$
4. Iterate open interval span `len = right - left` in increasing order from `2` up to `m - 1`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int maxCoins(vector<int>& nums) {
        int n = static_cast<int>(nums.size());
        vector<int> vals(n + 2, 1);
        for (int i = 0; i < n; ++i) {
            vals[i + 1] = nums[i];
        }

        int m = n + 2;
        vector<vector<int>> dp(m, vector<int>(m, 0));

        for (int len = 2; len < m; ++len) {
            for (int left = 0; left + len < m; ++left) {
                int right = left + len;
                int best = 0;
                for (int k = left + 1; k < right; ++k) {
                    int coins = vals[left] * vals[k] * vals[right] +
                                dp[left][k] + dp[k][right];
                    best = max(best, coins);
                }
                dp[left][right] = best;
            }
        }

        return dp[0][m - 1];
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {3, 1, 5, 8}` $\rightarrow$ `vals = {1, 3, 1, 5, 8, 1}` (`m = 6`)

- `len = 2` (single interior balloon):
  - `dp[0][2] = 1*3*1 = 3`, `dp[1][3] = 3*1*5 = 15`, `dp[2][4] = 1*5*8 = 40`, `dp[3][5] = 5*8*1 = 40`.
- `len = 3`:
  - `dp[0][3] = max(1*3*5 + 0 + 15, 1*1*5 + 3 + 0) = 30`.
  - `dp[1][4] = max(3*1*8 + 0 + 40, 3*5*8 + 15 + 0) = 135`.
  - `dp[2][5] = max(1*5*1 + 0 + 40, 1*8*1 + 40 + 0) = 48`.
- `len = 4`:
  - `dp[0][4] = 159`, `dp[1][5] = 159`.
- `len = 5` (`dp[0][5]`):
  - `k = 4` (`vals[4] = 8` burst last): `1*8*1 + dp[0][4] + dp[4][5] = 8 + 159 + 0 = 167`!

**Final Output:** `167`

### 4. Why This Works

Choosing the **last** operation rather than the **first** operation freezes the boundary multipliers `vals[left]` and `vals[right]` for the entire subproblem, restoring optimal substructure across disjoint intervals `(left, k)` and `(k, right)`.

### 5. Important Edge Cases & Follow-Ups

- **Single balloon (`nums = {5}`):** `vals = {1, 5, 1}`, `dp[0][2] = 1 * 5 * 1 = 5`.
- **Zero-value balloons (`nums = {0, 5, 0}`):** Zero balloons can safely be burst first (`0` coins) without affecting neighbor products, handled naturally by the recurrence.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n^3)$ | $O(n^2)$ open intervals `(left, right)`, each testing up to $O(n)$ last-burst choices `k`. |
| **Space** | $O(n^2)$ | Stores the $(n + 2) \times (n + 2)$ interval DP table. |

> **Interview Pattern:** Reverse-Order Interval DP (`k` = **last** action in open interval `(left, right)`). Whenever forward removals mutate neighbor adjacency, invert the timeline to pick the final element removed.
