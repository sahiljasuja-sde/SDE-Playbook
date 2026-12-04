---
title: Maximum Height by Stacking Cuboids
order: 1055
difficulty: Hard
leetcode: https://leetcode.com/problems/maximum-height-by-stacking-cuboids/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, lis, sorting]
subsection: "Dynamic Programming - Longest Increasing Subsequence"
---

# LeetCode 1691 — Maximum Height by Stacking Cuboids

**LeetCode:** [Maximum Height by Stacking Cuboids](https://leetcode.com/problems/maximum-height-by-stacking-cuboids/)

## Problem

Given `n` `cuboids` where the dimensions of the $i$-th cuboid is `cuboids[i] = [width_i, length_i, height_i]` (**0-indexed**). Choose a **subset** of `cuboids` and place them on each other. You can place cuboid `i` on cuboid `j` if `width_i <= width_j` and `length_i <= length_j` and `height_i <= height_j`. You can rearrange any cuboid's dimensions by rotating it to put it on another cuboid. Return *the **maximum height** of the stacked cuboids*.

**Example:**
```text
Input:  cuboids = {{50, 45, 20}, {95, 37, 53}, {45, 23, 12}}
Output: 190
Explanation: Orient each cuboid with largest dimension as height: {20,45,50}, {37,53,95}, {12,23,45} -> stack all 3 for 45 + 50 + 95 = 190.
```

---

## Optimal Approach: Internal Dimension Sort + Lexicographic Sort + 3D Weighted LIS ($O(n^2)$)

### 1. Core Intuition

Because each cuboid can be freely rotated, orient **every cuboid internally** so its dimensions are sorted ascending: `w <= l <= h` (making `h = cuboids[i][2]` its largest possible vertical height!).
1. **Exchange theorem:** If cuboid $A$ fits on cuboid $B$ under *any* rotations, then their sorted triples `(w_A <= l_A <= h_A)` and `(w_B <= l_B <= h_B)` satisfy `w_A <= w_B`, `l_A <= l_B`, and `h_A <= h_B`—meaning orienting every cuboid with its longest edge vertical is simultaneously optimal for **both** compatibility and total height!
2. Sort all `cuboids` lexicographically ascending (`sort(cuboids.begin(), cuboids.end())`) so every valid base cuboid `j` appears before any smaller cuboid `i` stacked above it (`j < i`).
3. Run 1D weighted LIS DP:
   $$\text{dp}[i] = h_i + \max\Big(0,\; \max_{0 \le j < i,\; w_j \le w_i \land l_j \le l_i \land h_j \le h_i} \text{dp}[j]\Big)$$

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int maxHeight(vector<vector<int>>& cuboids) {
        // 1. Orient each cuboid so w <= l <= h (maximizing vertical height h = c[2])
        for (auto& c : cuboids) {
            sort(c.begin(), c.end());
        }

        // 2. Sort cuboids lexicographically ascending so valid lower boxes precede upper boxes
        sort(cuboids.begin(), cuboids.end());

        int n = static_cast<int>(cuboids.size());
        vector<int> dp(n, 0);
        int bestHeight = 0;

        for (int i = 0; i < n; ++i) {
            dp[i] = cuboids[i][2];
            for (int j = 0; j < i; ++j) {
                if (cuboids[j][0] <= cuboids[i][0] &&
                    cuboids[j][1] <= cuboids[i][1] &&
                    cuboids[j][2] <= cuboids[i][2]) {
                    dp[i] = max(dp[i], dp[j] + cuboids[i][2]);
                }
            }
            bestHeight = max(bestHeight, dp[i]);
        }

        return bestHeight;
    }
};
```

### 3. Detailed Dry Run

**Input:** `cuboids = {{50, 45, 20}, {95, 37, 53}, {45, 23, 12}}`

- Step 1 (internal sort): `{{20, 45, 50}, {37, 53, 95}, {12, 23, 45}}`.
- Step 2 (lexicographic sort): `{{12, 23, 45}, {20, 45, 50}, {37, 53, 95}}`.
- Step 3 (3D LIS):
  - `i = 0`: `dp[0] = 45`.
  - `i = 1`: fits on `0` (`12<=20, 23<=45, 45<=50`) $\rightarrow$ `dp[1] = 45 + 50 = 95`.
  - `i = 2`: fits on `1` (`20<=37, 45<=53, 50<=95`) $\rightarrow$ `dp[2] = 95 + 95 = 190`.
- `bestHeight = 190`.

**Final Output:** `190`

### 4. Why This Works

Sorting internal dimensions eliminates all $6^n$ rotation combinations because the sorted order of two vectors preserves componentwise dominance (`a_sorted[k] <= b_sorted[k]` for `k = 0, 1, 2`) while placing the maximum dimension in slot `2` (`height`).

### 5. Important Edge Cases & Follow-Ups

- **Identical cuboids (`cuboids = {{7, 11, 17}, {7, 17, 11}, {11, 7, 17}}`):** Non-strict `<=` stacking rule allows all three identical cuboids to stack for `17 * 3 = 51`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n^2)$ | $O(n \log n)$ sorting followed by $O(n^2)$ 3-dimension dominance LIS DP ($n \le 100$). |
| **Space** | $O(n)$ | Stores `dp` array of size `n` and sorts `cuboids` in-place. |

> **Interview Pattern:** Canonical Orientation Sort + Multi-Dimensional Dominance LIS (`sort each box internally` $\implies$ `sort boxes lexicographically` $\implies$ `3D weighted LIS`).
