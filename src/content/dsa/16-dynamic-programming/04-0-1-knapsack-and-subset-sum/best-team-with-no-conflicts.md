---
title: Best Team With No Conflicts
order: 1034
difficulty: Medium
leetcode: https://leetcode.com/problems/best-team-with-no-conflicts/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, lis, sorting]
subsection: "Dynamic Programming - 0/1 Knapsack and Subset Sum"
---

# LeetCode 1626 — Best Team With No Conflicts

**LeetCode:** [Best Team With No Conflicts](https://leetcode.com/problems/best-team-with-no-conflicts/)

## Problem

You are the manager of a basketball team. For the upcoming tournament, you want to choose the team with the **highest overall score**. A conflict exists if a **younger** player has a **strictly higher** score than an **older** player. A conflict does **not** occur between players of the same age. Given two lists, `scores` and `ages`, return *the highest overall score of all possible basketball teams*.

**Example:**
```text
Input:  scores = {4, 5, 6, 5}, ages = {2, 1, 2, 1}
Output: 16
Explanation: Sort by (age, score): (1,5), (1,5), (2,4), (2,6). Choosing {(1,5), (1,5), (2,6)} yields 5 + 5 + 6 = 16.
```

---

## Optimal Approach: Age-Score Sort + Weighted Longest Non-Decreasing Subsequence DP ($O(n^2)$)

### 1. Core Intuition

Sort all players ascending by **`(age, score)`**. Once ordered by non-decreasing age (with same-age players sorted by non-decreasing score), player `i` (`j < i`) has **no conflict** with any earlier player `j` on the team **if and only if** `players[j].score <= players[i].score`!
- Let `dp[i]` be the maximum total score of a valid team whose last (oldest/highest-scored) member is `players[i]`:
  $$\text{dp}[i] = \text{players}[i].\text{score} + \max\big(0,\; \max_{0 \le j < i,\; \text{score}_j \le \text{score}_i} \text{dp}[j]\big)$$
- Return $\max_{0 \le i < n} \text{dp}[i]$.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

class Solution {
public:
    int bestTeamScore(vector<int>& scores, vector<int>& ages) {
        int n = static_cast<int>(scores.size());
        vector<pair<int, int>> players(n);
        for (int i = 0; i < n; ++i) {
            players[i] = {ages[i], scores[i]};
        }

        // Sort by age ascending, then score ascending
        sort(players.begin(), players.end());

        vector<int> dp(n, 0);
        int maxTeamScore = 0;

        for (int i = 0; i < n; ++i) {
            dp[i] = players[i].second;
            for (int j = 0; j < i; ++j) {
                if (players[j].second <= players[i].second) {
                    dp[i] = max(dp[i], dp[j] + players[i].second);
                }
            }
            maxTeamScore = max(maxTeamScore, dp[i]);
        }

        return maxTeamScore;
    }
};
```

### 3. Detailed Dry Run

**Input:** `scores = {4, 5, 6, 5}`, `ages = {2, 1, 2, 1}`

- Sorted `(age, score)`: `{(1, 5), (1, 5), (2, 4), (2, 6)}`.
- `i = 0 (1, 5)`: `dp[0] = 5`.
- `i = 1 (1, 5)`: `5 <= 5` (`j = 0`) $\rightarrow$ `dp[1] = 5 + 5 = 10`.
- `i = 2 (2, 4)`: no `j < 2` has `score <= 4` $\rightarrow$ `dp[2] = 4`.
- `i = 3 (2, 6)`: `j = 1` (`5 <= 6`) gives `10 + 6 = 16` $\rightarrow$ `dp[3] = 16`.
- `maxTeamScore = 16`.

**Final Output:** `16`

### 4. Why This Works

Breaking age ties by sorting `score` ascending guarantees that same-age players appear in non-decreasing score order and can all be combined without missing valid same-age teammates.

### 5. Important Edge Cases & Follow-Ups

- **Single player (`scores = {10}, ages = {5}`):** `dp[0] = 10`, returns `10`.
- **Follow-up — $O(n \log n)$ Fenwick Tree (BIT):** Coordinate-compress scores and query prefix max over `score <= players[i].second` in a Binary Indexed Tree to reduce $O(n^2)$ to $O(n \log n)$.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n^2)$ | $O(n \log n)$ sort followed by $O(n^2)$ pairwise LIS-style DP. |
| **Space** | $O(n)$ | Stores sorted `(age, score)` pairs and `dp` array of size `n`. |

> **Interview Pattern:** Two-Attribute Sort + Weighted Longest Non-Decreasing Subsequence (`sort by (attr1, attr2)` $\implies$ 1D DP on `attr2`).
