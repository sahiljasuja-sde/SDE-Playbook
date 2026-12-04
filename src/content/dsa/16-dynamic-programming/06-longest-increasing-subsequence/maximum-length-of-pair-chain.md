---
title: Maximum Length of Pair Chain
order: 1048
difficulty: Medium
leetcode: https://leetcode.com/problems/maximum-length-of-pair-chain/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, lis, greedy, sorting]
subsection: "Dynamic Programming - Longest Increasing Subsequence"
---

# LeetCode 646 — Maximum Length of Pair Chain

**LeetCode:** [Maximum Length of Pair Chain](https://leetcode.com/problems/maximum-length-of-pair-chain/)

## Problem

You are given an array of `n` pairs `pairs` where `pairs[i] = [left_i, right_i]` and `left_i < right_i`. A pair `p2 = [c, d]` **follows** a pair `p1 = [a, b]` if `b < c`. A **chain** of pairs can be formed in this fashion. Return *the length longest chain which can be formed*. You do not need to use up all the given intervals, and you can select pairs in any order.

**Example:**
```text
Input:  pairs = {{1, 2}, {2, 3}, {3, 4}}
Output: 2
Explanation: The longest chain is {1, 2} -> {3, 4} (length 2).
```

---

## Optimal Approach: End-Coordinate Sort + Greedy / LIS Selection ($O(n \log n)$)

### 1. Core Intuition

Because pairs can be chosen in **any order**, sorting by **right endpoint `right_i` ascending** orders intervals by earliest completion time. While standard LIS DP (`dp[i] = 1 + max_{j < i, pairs[j][1] < pairs[i][0]} dp[j]`) solves this in $O(n^2)$, sorting by `right_i` makes the greedy exchange argument exact in $O(n \log n)$:
- Always pick the next pair whose `left_i > curEnd` and update `curEnd = right_i` (leaving maximum room for subsequent pairs).

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

class Solution {
public:
    int findLongestChain(vector<vector<int>>& pairs) {
        sort(pairs.begin(), pairs.end(), [](const vector<int>& a, const vector<int>& b) {
            return a[1] < b[1];
        });

        int curEnd = INT_MIN;
        int chainLen = 0;

        for (const auto& p : pairs) {
            if (p[0] > curEnd) {
                ++chainLen;
                curEnd = p[1];
            }
        }

        return chainLen;
    }
};
```

### 3. Detailed Dry Run

**Input:** `pairs = {{1, 2}, {7, 8}, {4, 5}}`

- Sorted by `right_i`: `{{1, 2}, {4, 5}, {7, 8}}`.
- `{1, 2}`: `1 > INT_MIN` $\rightarrow$ `chainLen = 1, curEnd = 2`.
- `{4, 5}`: `4 > 2` $\rightarrow$ `chainLen = 2, curEnd = 5`.
- `{7, 8}`: `7 > 5` $\rightarrow$ `chainLen = 3, curEnd = 8`.

**Final Output:** `3`

### 4. Why This Works

If any optimal chain starts with a pair `[a, b]` whose `b > pairs[0][1]`, replacing `[a, b]` with `pairs[0]` preserves validity (`pairs[0][1] < b < nextLeft`) without reducing chain length.

### 5. Important Edge Cases & Follow-Ups

- **Touching endpoints (`{1, 2}` and `{2, 3}`):** Strict inequality `b < c` means `{2, 3}` cannot follow `{1, 2}`, enforced by `p[0] > curEnd`.
- **Follow-up — Non-overlapping Intervals (LC 435):** Uses the exact same end-time sort (`n - chainLen` removals when `>=` is allowed).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \log n)$ | Dominated by sorting `pairs` by `right_i`, followed by a single $O(n)$ sweep. |
| **Space** | $O(\log n)$ | In-place `std::sort` recursion stack ($O(1)$ auxiliary variables). |

> **Interview Pattern:** Interval End-Point Sort + LIS/Greedy Reduction (`sort by end ascending` $\implies$ pick whenever `start > curEnd`).
