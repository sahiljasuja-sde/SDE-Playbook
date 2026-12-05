---
title: Student Attendance Record II
order: 1089
difficulty: Hard
leetcode: https://leetcode.com/problems/student-attendance-record-ii/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, state-machine, combinatorics]
subsection: "Dynamic Programming - State Machine DP"
---

# LeetCode 552 — Student Attendance Record II

**LeetCode:** [Student Attendance Record II](https://leetcode.com/problems/student-attendance-record-ii/)

## Problem

An attendance record for a student can be represented as a string where each character signifies whether the student was absent (`'A'`), late (`'L'`), or present (`'P'`). Any student is eligible for an attendance award if they meet **both** of the following criteria:
- The student was absent (`'A'`) for **strictly fewer than 2** days **total**.
- The student was never late (`'L'`) for **3 or more consecutive** days.

Given an integer `n`, return *the **number** of possible attendance records of length `n` that make a student eligible for an attendance award*. The answer may be very large, so return it **modulo $10^9 + 7$**.

**Example:**
```text
Input:  n = 2
Output: 8
Explanation: All 9 length-2 strings except "AA" are eligible ("PP", "AP", "PA", "LP", "PL", "AL", "LA", "LL").
```

---

## Optimal Approach: 6-State Finite Automaton Rolling DP ($O(1)$ Space)

### 1. Core Intuition

An attendance prefix's eligibility depends **solely** on two bounded counters:
- `a in {0, 1}`: total `'A'`s used so far (`0` or `1`).
- `l in {0, 1, 2}`: length of the current trailing streak of `'L'`s (`0`, `1`, or `2`).

That defines a **6-state deterministic finite automaton** `dp[a][l]` (seeded with `dp[0][0] = 1` for the empty string). Appending one character for day `i` transitions cleanly into `nextDp[2][3]`:
1. **Append `'P'` (Present):** Preserves `a`, resets trailing lates to `0`:
   $$\text{nextDp}[a][0] \mathbin{+}= \text{dp}[a][l] \quad \forall a \in \{0, 1\},\; l \in \{0, 1, 2\}$$
2. **Append `'A'` (Absent, valid iff `a == 0`):** Increments `a` to `1`, resets trailing lates to `0`:
   $$\text{nextDp}[1][0] \mathbin{+}= \text{dp}[0][l] \quad \forall l \in \{0, 1, 2\}$$
3. **Append `'L'` (Late, valid iff `l < 2`):** Preserves `a`, increments trailing lates `l -> l + 1`:
   $$\text{nextDp}[a][l + 1] \mathbin{+}= \text{dp}[a][l] \quad \forall a \in \{0, 1\},\; l \in \{0, 1\}$$

### 2. Optimal C++ Solution

```cpp
#include <array>
#include <cstdint>
using namespace std;

class Solution {
public:
    int checkRecord(int n) {
        constexpr int64_t MOD = 1'000'000'007;

        // dp[absences][consecutiveLates]
        array<array<int64_t, 3>, 2> dp{};
        dp[0][0] = 1;

        for (int day = 0; day < n; ++day) {
            array<array<int64_t, 3>, 2> nextDp{};

            for (int a = 0; a < 2; ++a) {
                for (int l = 0; l < 3; ++l) {
                    int64_t ways = dp[a][l];
                    if (ways == 0) {
                        continue;
                    }

                    // 1. Append 'P': keeps absence count, resets trailing 'L' streak
                    nextDp[a][0] = (nextDp[a][0] + ways) % MOD;

                    // 2. Append 'A': allowed only when 0 absences so far, resets trailing 'L'
                    if (a == 0) {
                        nextDp[1][0] = (nextDp[1][0] + ways) % MOD;
                    }

                    // 3. Append 'L': allowed only when fewer than 2 consecutive 'L's
                    if (l < 2) {
                        nextDp[a][l + 1] = (nextDp[a][l + 1] + ways) % MOD;
                    }
                }
            }

            dp = nextDp;
        }

        int64_t totalValid = 0;
        for (int a = 0; a < 2; ++a) {
            for (int l = 0; l < 3; ++l) {
                totalValid = (totalValid + dp[a][l]) % MOD;
            }
        }

        return static_cast<int>(totalValid);
    }
};
```

### 3. Detailed Dry Run

**Input:** `n = 2`

- Init (`day = 0`): `dp[0][0] = 1` (all others `0`).
- After `day = 1`:
  - `'P'`: `dp[0][0] = 1` (`"P"`).
  - `'A'`: `dp[1][0] = 1` (`"A"`).
  - `'L'`: `dp[0][1] = 1` (`"L"`).
- After `day = 2`:
  - From `dp[0][0] = 1`: `'P' -> next[0][0] += 1`, `'A' -> next[1][0] += 1`, `'L' -> next[0][1] += 1`.
  - From `dp[0][1] = 1`: `'P' -> next[0][0] += 1`, `'A' -> next[1][0] += 1`, `'L' -> next[0][2] += 1`.
  - From `dp[1][0] = 1`: `'P' -> next[1][0] += 1`, `'L' -> next[1][1] += 1`.
  - Final `dp`: `dp[0] = {2, 1, 1}`, `dp[1] = {3, 1, 0}` $\rightarrow$ sum = `2 + 1 + 1 + 3 + 1 + 0 = 8`.

**Final Output:** `8`

### 4. Why This Works

Every valid string maps to a unique path through the 6 automaton states, so summing all 6 states after `n` steps counts every eligible string modulo $10^9 + 7$ without storing any $O(n)$ DP table.

### 5. Important Edge Cases & Follow-Ups

- **`n == 1`:** Returns `1 + 1 + 1 = 3` (`"P"`, `"A"`, `"L"`).
- **Follow-up — $O(\log n)$ Matrix Exponentiation:** Representing the 6-state transition as a $6 \times 6$ matrix and raising it to power $n$ solves $n \le 10^{18}$ in $O(6^3 \log n)$ time!

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Evaluates 6 constant states per step for `n` steps. |
| **Space** | $O(1)$ | Fixed `2 x 3` `std::array` state registers. |

> **Interview Pattern:** Finite-State Automaton DP (`dp[globalQuotaUsed][consecutiveStreak]`). When validity rules track small finite counters, compress the entire history into a fixed-size `std::array` DFA.
