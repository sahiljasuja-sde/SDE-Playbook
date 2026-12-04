---
title: Target Sum
order: 1028
difficulty: Medium
leetcode: https://leetcode.com/problems/target-sum/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, knapsack, subset-sum]
subsection: "Dynamic Programming - 0/1 Knapsack and Subset Sum"
---

# LeetCode 494 — Target Sum

**LeetCode:** [Target Sum](https://leetcode.com/problems/target-sum/)

## Problem

You are given an integer array `nums` and an integer `target`. You want to build an **expression** out of `nums` by adding one of the symbols `'+'` and `'-'` before each integer in `nums` and then concatenate all the integers. Return the number of different **expressions** that you can build, which evaluates to `target`.

**Example:**
```text
Input:  nums = {1, 1, 1, 1, 1}, target = 3
Output: 5
Explanation: Choosing 4 elements with '+' (sum = 4) and 1 element with '-' (sum = 1) gives 4 - 1 = 3 in C(5, 4) = 5 ways.
```

---

## Optimal Approach: Algebraic Subset-Count Reduction + 0/1 Knapsack ($O(\text{Sum})$ Space)

### 1. Core Intuition

Partition the indices into those assigned `'+'` (subset $P$) and those assigned `'-'` (subset $N$):
$$\text{sum}(P) - \text{sum}(N) = \text{target}, \qquad \text{sum}(P) + \text{sum}(N) = \text{totalSum}$$
Adding the two equations eliminates $N$ and converts the signed-expression problem into a pure **Subset Sum Count** problem:
$$\text{sum}(P) = \frac{\text{totalSum} + \text{target}}{2}$$
1. If `abs(target) > totalSum` or `(totalSum + target) % 2 != 0`, no valid subset $P$ exists $\rightarrow$ return `0`.
2. Count subsets summing to `subsetTarget = (totalSum + target) / 2` with `dp[0] = 1` and reverse capacity sweep `dp[w] += dp[w - x]`.

### 2. Optimal C++ Solution

```cpp
#include <cstdlib>
#include <numeric>
#include <vector>
using namespace std;

class Solution {
public:
    int findTargetSumWays(vector<int>& nums, int target) {
        int totalSum = accumulate(nums.begin(), nums.end(), 0);
        if (abs(target) > totalSum || (totalSum + target) % 2 != 0) {
            return 0;
        }

        int subsetTarget = (totalSum + target) / 2;
        vector<int> dp(subsetTarget + 1, 0);
        dp[0] = 1;

        for (int x : nums) {
            for (int w = subsetTarget; w >= x; --w) {
                dp[w] += dp[w - x];
            }
        }

        return dp[subsetTarget];
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 1, 1, 1, 1}`, `target = 3` (`totalSum = 5`, `subsetTarget = (5 + 3) / 2 = 4`)

- Init: `dp = {1, 0, 0, 0, 0}`.
- After 1st `1`: `dp = {1, 1, 0, 0, 0}`.
- After 2nd `1`: `dp = {1, 2, 1, 0, 0}`.
- After 3rd `1`: `dp = {1, 3, 3, 1, 0}`.
- After 4th `1`: `dp = {1, 4, 6, 4, 1}`.
- After 5th `1`: `dp = {1, 5, 10, 10, 5}` $\rightarrow$ `dp[4] = 5`.

**Final Output:** `5`

### 4. Why This Works

Every subset $P \subseteq \text{nums}$ uniquely fixes its complement $N = \text{nums} \setminus P$, establishing a 1-to-1 bijection between signed expressions equaling `target` and subsets summing to `(totalSum + target) / 2`.

### 5. Important Edge Cases & Follow-Ups

- **Zeros in `nums` (`nums = {0, 0, 1}, target = 1`):** When `x == 0`, the reverse loop `w = subsetTarget` down to `0` executes `dp[w] += dp[w]`, automatically doubling the count (`+0` and `-0`) for every zero!
- **Negative `target` (`nums = {1}, target = -2`):** `abs(target) > totalSum` prevents negative `subsetTarget` indexing.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \cdot \text{subsetTarget})$ | Updates `subsetTarget + 1` states per element. |
| **Space** | $O(\text{subsetTarget})$ | Single 1D integer count table of size `(totalSum + target) / 2 + 1`. |

> **Interview Pattern:** Signed-Partition-to-Subset-Count (`P - N = target` & `P + N = S` $\implies$ `sum(P) = (S + target) / 2`).
