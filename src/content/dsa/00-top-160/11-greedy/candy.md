---
title: Candy
order: 134
subsection: "Greedy"
difficulty: Hard
leetcode: https://leetcode.com/problems/candy/
tags: [dsa, cpp, faang-160, greedy, arrays]
---

# LeetCode 135 — Candy

**LeetCode:** [Candy](https://leetcode.com/problems/candy/)

## Problem

There are `n` children standing in a line. Each child is assigned a rating value given in the integer array `ratings`. You are giving candies to these children subjected to the following requirements:
- Each child must have **at least one candy**.
- Children with a **higher rating** get more candies than their immediate neighbors.

Return the **minimum number of candies** you need to have to distribute the candies to the children.

**Example:**
```text
Input:  ratings = {1, 0, 2}
Output: 5
Explanation: Allocate {2, 1, 2} candies -> total 5.
```

---

## Optimal Approach: Two-Pass Bidirectional Neighbor Slope Greedy

### 1. Core Intuition

Enforcing both left-neighbor and right-neighbor constraints simultaneously is tricky in one pass, so decouple them into **two independent directional passes**:
1. Initialize `vector<int> candies(n, 1)` (every child starts with the mandatory minimum of `1` candy).
2. **Left-to-right pass (`i = 1 .. n - 1`):** Enforce left-neighbor rule—whenever `ratings[i] > ratings[i - 1]`, set `candies[i] = candies[i - 1] + 1`.
3. **Right-to-left pass (`i = n - 2 .. 0`):** Enforce right-neighbor rule—whenever `ratings[i] > ratings[i + 1]`, set `candies[i] = max(candies[i], candies[i + 1] + 1)` (using `max` preserves the left-slope height already earned by peak elements!).
4. Sum `candies`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

class Solution {
public:
    int candy(vector<int>& ratings) {
        int n = static_cast<int>(ratings.size());
        vector<int> candies(n, 1);

        // Pass 1: Satisfy left-neighbor inequality
        for (int i = 1; i < n; ++i) {
            if (ratings[i] > ratings[i - 1]) {
                candies[i] = candies[i - 1] + 1;
            }
        }

        // Pass 2: Satisfy right-neighbor inequality without breaking Pass 1
        for (int i = n - 2; i >= 0; --i) {
            if (ratings[i] > ratings[i + 1]) {
                candies[i] = max(candies[i], candies[i + 1] + 1);
            }
        }

        return accumulate(candies.begin(), candies.end(), 0);
    }
};
```

### 3. Detailed Dry Run

**Input:** `ratings = {1, 2, 87, 87, 87, 2, 1}`

- Init: `candies = {1, 1, 1, 1, 1, 1, 1}`.
- Pass 1 (Left $\rightarrow$ Right): `candies = {1, 2, 3, 1, 1, 1, 1}`.
- Pass 2 (Right $\rightarrow$ Left):
  - `i = 5 (2 > 1)`: `candies[5] = max(1, 2) = 2`.
  - `i = 4 (87 > 2)`: `candies[4] = max(1, 3) = 3`.
  - `i = 3 (87 == 87)`: unchanged (`1`).
  - `i = 2 (87 == 87)`: unchanged (`3`).
  - Final `candies = {1, 2, 3, 1, 3, 2, 1}`.
- Sum = `1 + 2 + 3 + 1 + 3 + 2 + 1 = 13`.

**Final Output:** `13`

### 4. Why This Works

Taking `candies[i] = max(leftSlopeHeight[i], rightSlopeHeight[i])` gives each peak the exact tightest integer bound required to dominate both its ascending left chain and descending right chain simultaneously.

### 5. Important Edge Cases & Follow-Ups

- **Equal adjacent ratings (`ratings = {1, 2, 2}`):** Strictly greater `>` means equal neighbors do *not* require equal candy (`{1, 2, 1} -> 4`).
- **Follow-up — $O(1)$ Extra Space:** Track ascending/descending slope lengths `up`, `down`, and `peak` in a single pass, adding `1` extra candy to the peak whenever `down > peak`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Two linear passes plus an $O(n)$ accumulation sweep. |
| **Space** | $O(n)$ | Stores `candies` array of length `n` (can be compressed to $O(1)$ via slope lengths). |

> **Interview Pattern:** Two-Pass Bidirectional Constraint Decomposition (`L->R` then `R->L` with `max(dp[i], dp[i + 1] + 1)`). Standard pattern whenever local optimality depends on both left and right neighbors.
