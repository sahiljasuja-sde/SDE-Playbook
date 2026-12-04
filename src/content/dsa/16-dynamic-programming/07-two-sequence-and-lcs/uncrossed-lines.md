---
title: Uncrossed Lines
order: 1057
difficulty: Medium
leetcode: https://leetcode.com/problems/uncrossed-lines/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, lcs, arrays]
subsection: "Dynamic Programming - Two Sequences and Longest Common Subsequence"
---

# LeetCode 1035 — Uncrossed Lines

**LeetCode:** [Uncrossed Lines](https://leetcode.com/problems/uncrossed-lines/)

## Problem

You are given two integer arrays `nums1` and `nums2`. We write the integers of `nums1` and `nums2` (in the order they are given) on two separate horizontal lines. We may draw connecting lines: a straight line connecting two numbers `nums1[i]` and `nums2[j]` such that `nums1[i] == nums2[j]` and the line we draw **does not intersect** any other connecting (non-horizontal) line. Note that a connecting line cannot intersect even at the endpoints. Return *the maximum number of connecting lines we can draw in this way*.

**Example:**
```text
Input:  nums1 = {1, 4, 2}, nums2 = {1, 2, 4}
Output: 2
Explanation: Connect (0, 0) [1-1] and (1, 2) [4-4] without crossing -> 2 lines.
```

---

## Optimal Approach: Direct Isomorphic Reduction to Integer LCS ($O(\min(M, N))$ Space)

### 1. Core Intuition

Two connecting segments `(i1, j1)` and `(i2, j2)` with `i1 < i2` do **not** cross (and do not share endpoints) **if and only if** `j1 < j2`! Therefore, a valid set of non-intersecting connecting lines is strictly an **order-preserving common subsequence** of `nums1` and `nums2`—making this problem 100% isomorphic to **Longest Common Subsequence (LC 1143)** over integer arrays.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

class Solution {
public:
    int maxUncrossedLines(vector<int>& nums1, vector<int>& nums2) {
        if (nums1.size() < nums2.size()) {
            swap(nums1, nums2);
        }

        int m = static_cast<int>(nums1.size());
        int n = static_cast<int>(nums2.size());
        vector<int> dp(n + 1, 0);

        for (int i = 1; i <= m; ++i) {
            int prevDiag = 0;
            for (int j = 1; j <= n; ++j) {
                int savedTop = dp[j];
                if (nums1[i - 1] == nums2[j - 1]) {
                    dp[j] = 1 + prevDiag;
                } else {
                    dp[j] = max(dp[j], dp[j - 1]);
                }
                prevDiag = savedTop;
            }
        }

        return dp[n];
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums1 = {2, 5, 1, 2, 5}`, `nums2 = {10, 5, 2, 1, 5, 2}`

- Common subsequences of maximum length: `{5, 1, 5}` and `{5, 2, 5}` (length `3`).
- `dp` final row evaluates to `3`.

**Final Output:** `3`

### 4. Why This Works

Monotonicity (`i_1 < i_2 < ... < i_k` and `j_1 < j_2 < ... < j_k`) is both necessary and sufficient for planar straight lines between two parallel rows to avoid crossing or sharing endpoints.

### 5. Important Edge Cases & Follow-Ups

- **No matching numbers (`nums1 = {1, 2}, nums2 = {3, 4}`):** Returns `0`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(M \cdot N)$ | Evaluates each `(i, j)` pair once. |
| **Space** | $O(\min(M, N))$ | Single rolling 1D array sized to the shorter vector. |

> **Interview Pattern:** Geometric Non-Crossing $\iff$ Monotonic Index Pairing $\iff$ Classic LCS.
