---
title: Split Array With Same Average
order: 1036
difficulty: Hard
leetcode: https://leetcode.com/problems/split-array-with-same-average/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, knapsack, bitmask]
subsection: "Dynamic Programming - 0/1 Knapsack and Subset Sum"
---

# LeetCode 805 — Split Array With Same Average

**LeetCode:** [Split Array With Same Average](https://leetcode.com/problems/split-array-with-same-average/)

## Problem

You are given an integer array `nums`. You should move each element of `nums` into one of the two arrays `A` and `B` such that `A` and `B` are **non-empty**, and `average(A) == average(B)`. Return `true` if it is possible to achieve that and `false` otherwise.

**Example:**
```text
Input:  nums = {1, 2, 3, 4, 5, 6, 7, 8}
Output: true
Explanation: Split into A = {1, 4, 5, 8} (avg 4.5) and B = {2, 3, 6, 7} (avg 4.5).
```

---

## Optimal Approach: Exact-Cardinality Bitmask 0/1 Subset Sum ($O(S)$ Space)

### 1. Core Intuition

Let $N = \text{nums.size()}$ and $S = \sum \text{nums}$. Two non-empty subsets $A$ (of size $k$, with $1 \le k \le \lfloor N / 2 \rfloor$) and $B = \text{nums} \setminus A$ have equal averages if and only if $A$'s average equals the whole array's average:
$$\frac{\text{sum}(A)}{k} = \frac{S}{N} \iff \text{sum}(A) = \frac{S \cdot k}{N}$$
1. **Divisibility Pruning:** Check if *any* $k \in [1, \lfloor N / 2 \rfloor]$ satisfies $(S \cdot k) \bmod N == 0$. If none does, return `false` immediately in $O(N)$ time!
2. **Bitmask-Packed Size-Constrained 0/1 Knapsack:** Since $N \le 30$, pack all achievable subset cardinalities for sum `s` into a single 32-bit `uint32_t dp[s]`, where bit `k` is `1` iff some subset of size `k` sums to `s`:
   - Seed `dp[0] = 1` (size `0` sums to `0`).
   - For each `x` in `nums`, sweep `s` backward from `S` down to `x`:
     $$\text{dp}[s] \mathbin{\vert{}}= (\text{dp}[s - x] \ll 1)$$
3. Finally, check if `(dp[(S * k) / N] & (1u << k)) != 0` for any valid `k in [1, N / 2]`.

### 2. Optimal C++ Solution

```cpp
#include <cstdint>
#include <numeric>
#include <vector>
using namespace std;

class Solution {
public:
    bool splitArraySameAverage(vector<int>& nums) {
        int n = static_cast<int>(nums.size());
        int halfN = n / 2;
        int totalSum = accumulate(nums.begin(), nums.end(), 0);

        // Early pruning: at least one subset size k in [1, n/2] must make (totalSum * k) divisible by n
        bool possible = false;
        for (int k = 1; k <= halfN; ++k) {
            if ((totalSum * k) % n == 0) {
                possible = true;
                break;
            }
        }
        if (!possible) {
            return false;
        }

        // dp[s]: bitmask of subset sizes k that can form sum s (bit 0 = size 0)
        vector<uint32_t> dp(totalSum + 1, 0);
        dp[0] = 1u;

        for (int x : nums) {
            for (int s = totalSum; s >= x; --s) {
                dp[s] |= (dp[s - x] << 1);
            }
        }

        for (int k = 1; k <= halfN; ++k) {
            if ((totalSum * k) % n == 0) {
                int targetSum = (totalSum * k) / n;
                if (dp[targetSum] & (1u << k)) {
                    return true;
                }
            }
        }

        return false;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 2, 3, 4, 5, 6, 7, 8}` (`n = 8, halfN = 4, totalSum = 36`)

- Divisibility check: for `k = 2`, `(36 * 2) % 8 == 0` (`targetSum = 9`) $\rightarrow$ `possible = true`.
- After processing `1, 2, 3, 4`: `dp[9]` has bit `2` set (via `{4, 5}` later, or `{2, 3, 4}` sets bit `3` at `dp[9]`).
- For `k = 2, targetSum = 9`: `dp[9] & (1u << 2)` is non-zero (`{1, 8}`) $\rightarrow$ returns `true`!

**Final Output:** `true`

### 4. Why This Works

Bit-shifting `dp[s - x] << 1` advances every achievable subset cardinality by `+1` in a single CPU instruction, eliminating 2D `vector<vector<bool>>` allocation and inner cardinality loops.

### 5. Important Edge Cases & Follow-Ups

- **Single-element array (`nums = {0}`):** `halfN = 0`, divisibility loop finds no `k >= 1` (`possible = false`), returning `false` immediately because neither `A` nor `B` may be empty.
- **All zeros (`nums = {0, 0}`):** `k = 1`, `targetSum = 0`, `dp[0]` gains bit `1` (`0b11`), returning `true`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \cdot S)$ | Single bit-shift update per `(element, sum)` pair after $O(n)$ divisibility pruning. |
| **Space** | $O(S)$ | Stores one 32-bit cardinality bitmask per achievable sum `0 .. totalSum`. |

> **Interview Pattern:** Bitmask-Encoded Subset Cardinality (`dp[s] |= (dp[s - x] << 1)`). Replaces an entire boolean dimension `dp[s][k]` with one `uint32_t` word whenever $N \le 31$.
