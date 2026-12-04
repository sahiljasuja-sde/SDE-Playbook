---
title: Maximum Students Taking Exam
order: 1101
difficulty: Hard
leetcode: https://leetcode.com/problems/maximum-students-taking-exam/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, bitmask, profile-dp]
subsection: "Dynamic Programming - Bitmask, Digit, and Advanced DP"
---

# LeetCode 1349 — Maximum Students Taking Exam

**LeetCode:** [Maximum Students Taking Exam](https://leetcode.com/problems/maximum-students-taking-exam/)

## Problem

Given an `m x n` matrix `seats` that represents seats distributions in a classroom. If a seat is broken, it is denoted by `'#'` character otherwise it is denoted by a `'.'` character. Students can see the answers of those sitting next to the left, right, upper left and upper right, but they cannot see the answers of the student sitting directly in front or behind them. Return the **maximum** number of students that can take the exam together without any cheating being possible.

**Example:**
```text
Input:  seats = {{"#", ".", "#", "#", ".", "#"},
                 {".", "#", "#", "#", "#", "."},
                 {"#", ".", "#", "#", ".", "#"}}
Output: 4
Explanation: Place 2 students in row 0 (cols 1, 4) and 2 students in row 2 (cols 1, 4) = 4 students.
```

---

## Optimal Approach: Row-Profile Bitmask DP ($O(M \cdot 4^N)$)

### 1. Core Intuition

Because `1 <= m, n <= 8`, encode each row's seating assignment as an `n`-bit integer `mask` (`0 <= mask < (1 << n)`), where bit `c = 1` indicates a student seated in column `c`:
- Precompute `validSeatMask[r]` for each row `r` (bit `c = 1` iff `seats[r][c] == '.'`).
- A row profile `currMask` is **intra-row valid** iff:
  1. `(currMask & validSeatMask[r]) == currMask` (no student on a broken `'#'` seat), AND
  2. `(currMask & (currMask >> 1)) == 0` (no two students sit side-by-side in the same row).
- A transition from `prevMask` (row `r - 1`) to `currMask` (row `r`) is **inter-row valid** iff no student in `currMask` can peek upper-left (`prevMask >> 1`) or upper-right (`prevMask << 1`):
  $$\big(\text{currMask} \mathbin{\&} (\text{prevMask} \gg 1)\big) == 0 \quad\land\quad \big(\text{currMask} \mathbin{\&} (\text{prevMask} \ll 1)\big) == 0$$
- Maximize `dp[currMask] = max(dp[currMask], prevDp[prevMask] + __builtin_popcount(currMask))`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int maxStudents(vector<vector<char>>& seats) {
        int m = static_cast<int>(seats.size());
        int n = static_cast<int>(seats[0].size());
        int totalMasks = 1 << n;

        vector<int> validSeatMask(m, 0);
        for (int r = 0; r < m; ++r) {
            for (int c = 0; c < n; ++c) {
                if (seats[r][c] == '.') {
                    validSeatMask[r] |= (1 << c);
                }
            }
        }

        // Pre-filter intra-row valid masks (no adjacent horizontal students)
        vector<int> validRowMasks;
        for (int mask = 0; mask < totalMasks; ++mask) {
            if ((mask & (mask >> 1)) == 0) {
                validRowMasks.push_back(mask);
            }
        }

        vector<int> prevDp(totalMasks, -1);
        prevDp[0] = 0;

        for (int r = 0; r < m; ++r) {
            vector<int> currDp(totalMasks, -1);
            for (int currMask : validRowMasks) {
                if ((currMask & validSeatMask[r]) != currMask) {
                    continue;
                }
                int seatedNow = __builtin_popcount(static_cast<unsigned int>(currMask));

                for (int prevMask : validRowMasks) {
                    if (prevDp[prevMask] == -1) {
                        continue;
                    }
                    if ((currMask & (prevMask >> 1)) == 0 &&
                        (currMask & (prevMask << 1)) == 0) {
                        currDp[currMask] = max(currDp[currMask], prevDp[prevMask] + seatedNow);
                    }
                }
            }
            prevDp = move(currDp);
        }

        return *max_element(prevDp.begin(), prevDp.end());
    }
};
```

### 3. Detailed Dry Run

**Input:** `seats = {{"#", ".", "#", "#", ".", "#"}, {".", "#", "#", "#", "#", "."}, {"#", ".", "#", "#", ".", "#"}}` (`m = 3, n = 6`)

- `validSeatMask = {010010_2 (18), 100001_2 (33), 010010_2 (18)}`.
- Row 0: `currMask = 010010_2` (`2` students) $\rightarrow$ `prevDp[18] = 2`, `prevDp[0] = 0`.
- Row 1: `currMask = 100001_2` (`2` students) conflicts diagonally with `prevMask = 010010_2` (`(100001 & 001001) != 0`), so it pairs with `prevMask = 0` (`currDp[33] = 2`), while `currMask = 0` pairs with `prevMask = 18` (`currDp[0] = 2`).
- Row 2: `currMask = 010010_2` (`2` students) conflicts diagonally with `prevMask = 33`, so it pairs with `prevMask = 0` (`currDp[18] = 2 + 2 = 4`).
- Maximum across Row 2 = `4`.

**Final Output:** `4`

### 4. Why This Works

Pre-filtering `validRowMasks` (`(mask & (mask >> 1)) == 0`) reduces candidate profiles per row from $2^n$ to the Fibonacci number $F_{n+2}$ (only `55` masks instead of `256` when `n = 8`), making the nested loop run ~20x faster.

### 5. Important Edge Cases & Follow-Ups

- **All broken seats (`seats = {{"#"}}`):** Only `currMask = 0` passes `(currMask & validSeatMask[r]) == currMask`, returning `0`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(M \cdot F_{N+2}^2) \subset O(M \cdot 4^N)$ | Evaluates pairs of non-adjacent row profiles across $M$ rows ($M, N \le 8$). |
| **Space** | $O(2^N)$ | Rolling 1D profile arrays `prevDp` and `currDp` of size $2^N$. |

> **Interview Pattern:** Row-by-Row Bitmask Profile DP (`(curr & (curr >> 1)) == 0` for horizontal spacing; `(curr & (prev >> 1)) == 0 && (curr & (prev << 1)) == 0` for diagonal spacing).
