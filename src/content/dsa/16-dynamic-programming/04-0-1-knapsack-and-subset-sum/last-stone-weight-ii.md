---
title: Last Stone Weight II
order: 1029
difficulty: Medium
leetcode: https://leetcode.com/problems/last-stone-weight-ii/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, knapsack, subset-sum]
subsection: "Dynamic Programming - 0/1 Knapsack and Subset Sum"
---

# LeetCode 1049 — Last Stone Weight II

**LeetCode:** [Last Stone Weight II](https://leetcode.com/problems/last-stone-weight-ii/)

## Problem

You are given an array of integers `stones` where `stones[i]` is the weight of the $i$-th stone. On each turn, choose any two stones and smash them together: if `x == y`, both are destroyed; if `x < y`, `x` is destroyed and `y` has new weight `y - x`. Return *the smallest possible weight of the left stone* (or `0` if none remain).

**Example:**
```text
Input:  stones = {2, 7, 4, 1, 8, 1}
Output: 1
Explanation: Partition into {2, 4, 1, 1} (sum 8) and {7, 8} (sum 15) -> min difference = 23 - 2*11 = 1 (via {7, 4} = 11 vs {8, 2, 1, 1} = 12).
```

---

## Optimal Approach: Minimum Subset-Difference 0/1 Knapsack ($O(\text{Sum})$ Space)

### 1. Core Intuition

Every smash `y - x` recursively assigns `+` and `-` signs to the original stone weights, so the final remaining stone equals `|sum(A) - sum(B)|` for some partition `(A, B)` of `stones`. With `totalSum = sum(A) + sum(B)` and `sum(B) <= totalSum / 2`:
$$\text{sum}(A) - \text{sum}(B) = \text{totalSum} - 2 \cdot \text{sum}(B)$$
To minimize this difference, find the **largest achievable subset sum `w <= totalSum / 2`** via 0/1 Subset Sum DP and return `totalSum - 2 * w`.

### 2. Optimal C++ Solution

```cpp
#include <numeric>
#include <vector>
using namespace std;

class Solution {
public:
    int lastStoneWeightII(vector<int>& stones) {
        int totalSum = accumulate(stones.begin(), stones.end(), 0);
        int half = totalSum / 2;

        vector<bool> dp(half + 1, false);
        dp[0] = true;

        for (int weight : stones) {
            for (int w = half; w >= weight; --w) {
                dp[w] = dp[w] || dp[w - weight];
            }
        }

        for (int w = half; w >= 0; --w) {
            if (dp[w]) {
                return totalSum - 2 * w;
            }
        }

        return 0;
    }
};
```

### 3. Detailed Dry Run

**Input:** `stones = {2, 7, 4, 1, 8, 1}` (`totalSum = 23`, `half = 11`)

- `weight = 2`: `dp[2] = true`.
- `weight = 7`: `dp[9] = true, dp[7] = true`.
- `weight = 4`: `dp[11] = true, dp[6] = true, dp[4] = true`.
- Remaining weights keep `dp[11] = true`.
- Highest reachable `w <= 11` is `11` $\rightarrow$ `23 - 2 * 11 = 1`.

**Final Output:** `1`

### 4. Why This Works

Any valid partition `(A, B)` with `sum(B) <= totalSum / 2` can be realized by repeatedly smashing the heaviest remaining stones from opposite groups until at most one stone remains with weight `totalSum - 2 * sum(B)`.

### 5. Important Edge Cases & Follow-Ups

- **Single stone (`stones = {31}`):** `half = 15`, only `dp[0] = true`, returning `31 - 0 = 31`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \cdot \text{totalSum})$ | Runs 0/1 Subset Sum up to `totalSum / 2`. |
| **Space** | $O(\text{totalSum})$ | Boolean reachability array of size `totalSum / 2 + 1`. |

> **Interview Pattern:** Minimum Two-Subset Difference (`totalSum - 2 * maxAchievableSubsetSumUpToHalf`).
