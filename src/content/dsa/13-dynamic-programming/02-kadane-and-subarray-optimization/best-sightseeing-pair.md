---
title: Best Sightseeing Pair
order: 1016
difficulty: Medium
leetcode: https://leetcode.com/problems/best-sightseeing-pair/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, kadane, arrays]
subsection: "Dynamic Programming - Kadane and Subarray Optimization"
---

# LeetCode 1014 — Best Sightseeing Pair

**LeetCode:** [Best Sightseeing Pair](https://leetcode.com/problems/best-sightseeing-pair/)

## Problem

You are given an integer array `values` where `values[i]` represents the value of the $i$-th sightseeing spot. Two sightseeing spots `i` and `j` have a **distance** `j - i` between them. The **score** of a pair (`i < j`) of sightseeing spots is `values[i] + values[j] + i - j`: the sum of the values of the sightseeing spots, minus the distance between them. Return *the maximum score of a pair of sightseeing spots*.

**Example:**
```text
Input:  values = {8, 1, 5, 2, 6}
Output: 11
Explanation: Pair (i = 0, j = 2) scores (8 + 0) + (5 - 2) = 11.
```

---

## Optimal Approach: Index-Decoupled Running Prefix-Max DP ($O(1)$ Space)

### 1. Core Intuition

Rearrange the pairwise score formula to separate variables depending on `i` from variables depending on `j` (`i < j`):
$$\text{score}(i, j) = \underbrace{(\text{values}[i] + i)}_{\text{depends only on } i} \;+\; \underbrace{(\text{values}[j] - j)}_{\text{depends only on } j}$$
For any fixed right endpoint `j`, the optimal partner `i < j` is simply whichever index `0 <= i < j` maximizes `values[i] + i`! Maintain `bestLeft = max_{0 <= i < j}(values[i] + i)` in a single left-to-right sweep:
1. Evaluate `maxScore = max(maxScore, bestLeft + values[j] - j)`.
2. Update `bestLeft = max(bestLeft, values[j] + j)` for future indices `> j`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int maxScoreSightseeingPair(vector<int>& values) {
        int bestLeft = values[0] + 0;
        int maxScore = 0;

        for (int j = 1; j < static_cast<int>(values.size()); ++j) {
            maxScore = max(maxScore, bestLeft + values[j] - j);
            bestLeft = max(bestLeft, values[j] + j);
        }

        return maxScore;
    }
};
```

### 3. Detailed Dry Run

**Input:** `values = {8, 1, 5, 2, 6}`

- Init: `bestLeft = 8 + 0 = 8`, `maxScore = 0`.
- `j = 1 (1)`: `maxScore = max(0, 8 + (1 - 1)) = 8`; `bestLeft = max(8, 1 + 1) = 8`.
- `j = 2 (5)`: `maxScore = max(8, 8 + (5 - 2)) = 11`; `bestLeft = max(8, 5 + 2) = 8`.
- `j = 3 (2)`: `maxScore = max(11, 8 + (2 - 3)) = 11`; `bestLeft = max(8, 2 + 3) = 8`.
- `j = 4 (6)`: `maxScore = max(11, 8 + (6 - 4)) = 11`; `bestLeft = max(8, 6 + 4) = 10`.

**Final Output:** `11`

### 4. Why This Works

Grouping `values[i] + i` eliminates the $O(n^2)$ nested pair search because `values[i] + i` is invariant with respect to `j`, allowing a single running prefix maximum to serve every future `j`.

### 5. Important Edge Cases & Follow-Ups

- **Two elements (`values = {1, 2}`):** Loop runs once for `j = 1`, returning `(1 + 0) + (2 - 1) = 2`.
- **Follow-up — Best Time to Buy and Sell Stock (LC 121):** Exact same algebraic decoupling (`max(prices[j] - min_{i < j} prices[i])`).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass from `j = 1` to `n - 1`. |
| **Space** | $O(1)$ | Tracks only two scalar integers (`bestLeft`, `maxScore`). |

> **Interview Pattern:** Algebraic Index Separation (`(A[i] + i) + (A[j] - j)` $\implies$ track `max(A[i] + i)` while scanning `j`).
