---
title: Grumpy Bookstore Owner
order: 6
subsection: Sliding Window
difficulty: Medium
tags: [dsa, cpp, sliding-window, array]
---

# LeetCode 1052 — Grumpy Bookstore Owner

**LeetCode:** [#1052 Grumpy Bookstore Owner](https://leetcode.com/problems/grumpy-bookstore-owner/) · Medium

## Problem

There is a bookstore owner that has a store open for `n` minutes. Every minute, some number of customers enter the store (`customers[i]`). The bookstore owner is grumpy during minute `i` if `grumpy[i] == 1`, and not grumpy if `grumpy[i] == 0`. When the owner is grumpy, customers of that minute are not satisfied; otherwise, they are satisfied.

The bookstore owner knows a secret technique to keep themselves not grumpy for `minutes` consecutive minutes, but can only use it once. Return the maximum number of customers that can be satisfied throughout the day.

**Example:**
```text
Input:  customers = {1, 0, 1, 2, 1, 1, 7, 5}, grumpy = {0, 1, 0, 1, 0, 1, 0, 1}, minutes = 3
Output: 16
Explanation:
Baseline satisfied (grumpy == 0): 1 + 1 + 1 + 7 = 10.
Using the 3-minute technique on the last 3 minutes rescues 1 + 0 + 5 = 6 grumpy customers.
Total = 10 + 6 = 16.
```

---

## Optimal Approach: Baseline Separation + Fixed-Size Sliding Window

### 1. Core Intuition

Separate the customers into two independent groups:
1. **Baseline satisfied (`grumpy[i] == 0`):** These customers are always satisfied regardless of where the secret technique is applied.
2. **Rescuable customers (`grumpy[i] == 1`):** Applying the secret technique to a fixed window of length `minutes` converts `customers[i]` from dissatisfied to satisfied whenever `grumpy[i] == 1`.

Thus, the problem reduces to summing all baseline customers plus finding the **maximum fixed-window sum** of `customers[i] * grumpy[i]` over a window of size `minutes`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int maxSatisfied(vector<int>& customers, vector<int>& grumpy, int minutes) {
        int n = static_cast<int>(customers.size());
        int baseSatisfied = 0;
        int windowRescued = 0;

        // Process initial window [0..minutes - 1]
        for (int i = 0; i < minutes; ++i) {
            if (grumpy[i] == 0) {
                baseSatisfied += customers[i];
            } else {
                windowRescued += customers[i];
            }
        }

        int maxRescued = windowRescued;

        // Slide the fixed window of length 'minutes' across the rest of the day
        for (int i = minutes; i < n; ++i) {
            if (grumpy[i] == 0) {
                baseSatisfied += customers[i];
            } else {
                windowRescued += customers[i];
            }

            if (grumpy[i - minutes] == 1) {
                windowRescued -= customers[i - minutes];
            }

            maxRescued = max(maxRescued, windowRescued);
        }

        return baseSatisfied + maxRescued;
    }
};
```

### 3. Detailed Dry Run

**Input:** `customers = {1, 0, 1, 2, 1, 1, 7, 5}`, `grumpy = {0, 1, 0, 1, 0, 1, 0, 1}`, `minutes = 3`

- **Initial Window (`i = 0..2`):**
  - `i = 0`: `grumpy = 0` $\rightarrow$ `baseSatisfied = 1`
  - `i = 1`: `grumpy = 1` $\rightarrow$ `windowRescued = 0`
  - `i = 2`: `grumpy = 0` $\rightarrow$ `baseSatisfied = 2`
  - `maxRescued = 0`.
- **`i = 3`:** `grumpy[3] = 1` (`+2`), evict `i = 0` (`grumpy[0] = 0`, no change to `windowRescued`) $\rightarrow$ `windowRescued = 2, maxRescued = 2`.
- **`i = 4`:** `grumpy[4] = 0` (`baseSatisfied = 3`), evict `i = 1` (`grumpy[1] = 1`, `-0`) $\rightarrow$ `windowRescued = 2`.
- **`i = 5`:** `grumpy[5] = 1` (`+1`), evict `i = 2` (`grumpy[2] = 0`) $\rightarrow$ `windowRescued = 3, maxRescued = 3`.
- **`i = 6`:** `grumpy[6] = 0` (`baseSatisfied = 10`), evict `i = 3` (`grumpy[3] = 1`, `-2`) $\rightarrow$ `windowRescued = 1`.
- **`i = 7`:** `grumpy[7] = 1` (`+5`), evict `i = 4` (`grumpy[4] = 0`) $\rightarrow$ `windowRescued = 6, maxRescued = 6`.

**Final Output:** `baseSatisfied (10) + maxRescued (6) = 16`

### 4. Why This Works

Decomposing the objective into $\text{Total} = \text{Constant Baseline} + \text{Window Gain}$ removes the conditional branching from the optimization objective and turns it into a pure fixed-size sliding window in one pass.

### 5. Important Edge Cases

- **`minutes == n`:** The entire day is covered by the initial loop; every customer is satisfied.
- **Owner is never grumpy (`grumpy` is all `0`s):** `maxRescued = 0`, returns sum of all `customers`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass computing both baseline and sliding rescued gain simultaneously. |
| **Space** | $O(1)$ | Constant extra integer accumulators. |

&gt; **Interview Pattern:** Fixed-Window Gain Maximization. When an operation overrides a penalty for $k$ consecutive steps, isolate the invariant baseline score and slide a $k$-sized window over the incremental delta.
