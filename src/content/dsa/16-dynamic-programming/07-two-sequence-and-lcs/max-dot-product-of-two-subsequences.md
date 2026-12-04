---
title: Max Dot Product of Two Subsequences
order: 1065
difficulty: Hard
leetcode: https://leetcode.com/problems/max-dot-product-of-two-subsequences/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, lcs, arrays]
subsection: "Dynamic Programming - Two Sequences and Longest Common Subsequence"
---

# LeetCode 1458 — Max Dot Product of Two Subsequences

**LeetCode:** [Max Dot Product of Two Subsequences](https://leetcode.com/problems/max-dot-product-of-two-subsequences/)

## Problem

Given two arrays `nums1` and `nums2`. Return the maximum dot product between **non-empty** subsequences of `nums1` and `nums2` with the same length.

**Example:**
```text
Input:  nums1 = {2, 1, -2, 5}, nums2 = {3, 0, -6}
Output: 18
Explanation: Take subsequence {2, -2} from nums1 and {3, -6} from nums2 -> 2*3 + (-2)*(-6) = 18.
```

---

## Optimal Approach: Non-Empty Resettable Pair-Product LCS DP ($O(N)$ Space)

### 1. Core Intuition

Unlike standard LCS (where an empty subsequence has valid length `0`), this problem mandates **non-empty** subsequences—so if all pairwise products are negative (e.g., `nums1 = {-1, -1}` and `nums2 = {1, 1}`), the answer must be `-1`, **not `0`**!

Initialize `dp` with `NEG_INF = -1e9` and evaluate 4 transitions at `(i, j)` with `prod = nums1[i - 1] * nums2[j - 1]`:
1. **Start a brand-new 1-element subsequence pair at `(i - 1, j - 1)`:** `prod` (essential when `prevDiag` is negative or `NEG_INF`!).
2. **Extend an earlier non-empty subsequence pair:** `prod + prevDiag`.
3. **Skip `nums1[i - 1]`:** `dp[j]` (top).
4. **Skip `nums2[j - 1]`:** `dp[j - 1]` (left).

$$\text{dp}[j] = \max\big(\text{prod},\; \text{prod} + \text{prevDiag},\; \text{dp}[j],\; \text{dp}[j - 1]\big)$$

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int maxDotProduct(vector<int>& nums1, vector<int>& nums2) {
        int m = static_cast<int>(nums1.size());
        int n = static_cast<int>(nums2.size());

        const int NEG_INF = -1e9;
        vector<int> dp(n + 1, NEG_INF);

        for (int i = 1; i <= m; ++i) {
            int prevDiag = NEG_INF;
            for (int j = 1; j <= n; ++j) {
                int savedTop = dp[j];
                int prod = nums1[i - 1] * nums2[j - 1];

                int bestWithCurrent = max(prod, prod + prevDiag);
                dp[j] = max({bestWithCurrent, dp[j], dp[j - 1]});

                prevDiag = savedTop;
            }
        }

        return dp[n];
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums1 = {2, 1, -2, 5}`, `nums2 = {3, 0, -6}`

- Init: `dp = {-INF, -INF, -INF, -INF}`.
- `i = 1 (2)`: `dp = {-INF, 6, 6, 6}`.
- `i = 2 (1)`: `dp = {-INF, 6, 6, 6}`.
- `i = 3 (-2)`:
  - `j = 1 (3)`: `prod = -6` $\rightarrow$ `dp[1] = 6`.
  - `j = 2 (0)`: `prod = 0` $\rightarrow$ `dp[2] = 6`.
  - `j = 3 (-6)`: `prod = 12`, `prod + prevDiag (6) = 18` $\rightarrow$ `dp[3] = 18`.
- `i = 4 (5)`: `j = 1 (15)`, `j = 2 (15)`, `j = 3 (18)` $\rightarrow$ `dp[3] = 18`.

**Final Output:** `18`

### 4. Why This Works

Including standalone `prod` alongside `prod + prevDiag` acts like Kadane's reset inside 2D LCS—discarding negative cumulative dot products while guaranteeing that every state in `dp` represents a strictly non-empty pair of subsequences.

### 5. Important Edge Cases & Follow-Ups

- **Opposite-sign arrays (`nums1 = {-1, -1}, nums2 = {1, 1}`):** `NEG_INF` sentinel prevents empty-subsequence `0` from polluting `max(...)`, returning `-1`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(M \cdot N)$ | Evaluates all $M \cdot N$ element pairs in $O(1)$ time. |
| **Space** | $O(N)$ | Single 1D rolling row of size `N + 1` (swapping shorter vector into `nums2` yields $O(\min(M, N))$). |

> **Interview Pattern:** Non-Empty Kadane-LCS Hybrid (`max({prod, prod + prevDiag, top, left})` initialized to `NEG_INF`).
