---
title: Arranging Coins
order: 6
subsection: Binary Search
difficulty: Easy
leetcode: https://leetcode.com/problems/arranging-coins/
tags: [dsa, cpp, binary-search, math]
---

# LeetCode 441 — Arranging Coins

**LeetCode:** [Arranging Coins](https://leetcode.com/problems/arranging-coins/)

## Problem

You have `n` coins and want to arrange them in a staircase where the `k`-th row (`1`-indexed) contains `k` coins. The final row may be incomplete. Return the total number of **complete** rows you can form.

**Example:**
```text
Input:  n = 8
Output: 3
Explanation: Rows 1, 2, and 3 require 1 + 2 + 3 = 6 coins. Row 4 needs 4 coins, leaving only 2 coins (incomplete).
```

---

## Optimal Approach: Binary Search for Last True (`TTT...FFF`)

### 1. Core Intuition

Forming `k` complete rows requires $\frac{k(k + 1)}{2}$ coins. Since $\frac{k(k + 1)}{2}$ is strictly increasing for $k \ge 0$, we want the **largest integer `k`** such that:
$$\frac{k(k + 1)}{2} \le n$$

To find the **last `true`** in `TTT...FFF` without an infinite loop when `high - low == 1`, bias the midpoint upward:
$$\text{mid} = \text{low} + \frac{\text{high} - \text{low} + 1}{2}$$
- If `mid * (mid + 1) / 2 <= n`, `mid` is feasible, so `low = mid`.
- Otherwise, `mid` requires too many coins, so `high = mid - 1`.

### 2. Optimal C++ Solution

```cpp
class Solution {
public:
    int arrangeCoins(int n) {
        long long low = 0;
        long long high = n;

        while (low < high) {
            long long mid = low + (high - low + 1) / 2;
            long long coinsNeeded = mid * (mid + 1) / 2;

            if (coinsNeeded <= n) {
                low = mid;
            } else {
                high = mid - 1;
            }
        }

        return static_cast<int>(low);
    }
};
```

### 3. Detailed Dry Run

**Input:** `n = 8`

- **Step 1:** `low = 0, high = 8` $\rightarrow$ `mid = 0 + (8 - 0 + 1) / 2 = 4`.
  - `coinsNeeded = 4 * 5 / 2 = 10 > 8` $\rightarrow$ `high = 3`.
- **Step 2:** `low = 0, high = 3` $\rightarrow$ `mid = 0 + (3 - 0 + 1) / 2 = 2`.
  - `coinsNeeded = 2 * 3 / 2 = 3 <= 8` $\rightarrow$ `low = 2`.
- **Step 3:** `low = 2, high = 3` $\rightarrow$ `mid = 2 + (3 - 2 + 1) / 2 = 3`.
  - `coinsNeeded = 3 * 4 / 2 = 6 <= 8` $\rightarrow$ `low = 3`.
- **Termination:** `low == high == 3` $\rightarrow$ return `3`.

### 4. Why This Works

Using the upper midpoint `low + (high - low + 1) / 2` guarantees `mid > low` whenever `low < high`, so setting `low = mid` always makes strict forward progress and never stalls on a 2-element interval `[low, low + 1]`.

### 5. Important Edge Cases

- **64-bit multiplication overflow:** When `n = 2^31 - 1`, `mid * (mid + 1)` can reach $\approx 4.6 \times 10^{18}$, requiring `long long` (`high` can even be tightened to `65535`).
- **`n = 1`:** `mid = 1`, `1 * 2 / 2 = 1 <= 1`, returns `1`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(\log n)$ | Binary search over `[0, n]` takes at most 31 iterations. |
| **Space** | $O(1)$ | Constant `long long` variables. |

&gt; **Interview Pattern:** Last-True Predicate Search (`TTT...FFF`). Whenever updating `low = mid` instead of `low = mid + 1`, always use the ceiling midpoint `low + (high - low + 1) / 2` to prevent infinite loops.
