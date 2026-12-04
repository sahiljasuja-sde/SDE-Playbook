---
title: Guess Number Higher or Lower
order: 5
subsection: Binary Search
difficulty: Easy
leetcode: https://leetcode.com/problems/guess-number-higher-or-lower/
tags: [dsa, cpp, binary-search, interactive]
---

# LeetCode 374 — Guess Number Higher or Lower

**LeetCode:** [Guess Number Higher or Lower](https://leetcode.com/problems/guess-number-higher-or-lower/)

## Problem

A secret integer `pick` is chosen from `1` to `n`. You can query `int guess(int num)`, which returns `-1` if `num > pick`, `1` if `num < pick`, and `0` if `num == pick`. Return the secret number `pick`.

**Example:**
```text
Input:  n = 10, pick = 4
Output: 4
Explanation: guess(5) -> -1, guess(2) -> 1, guess(3) -> 1, guess(4) -> 0.
```

---

## Optimal Approach: Three-Way Interactive Binary Search

### 1. Core Intuition

This is a direct 1-indexed interactive binary search on `[1, n]`:
- Query `mid = low + (high - low) / 2`.
- `res == 0`: exact match, return `mid`.
- `res < 0` (`mid > pick`): secret number is smaller, so `high = mid - 1`.
- `res > 0` (`mid < pick`): secret number is larger, so `low = mid + 1`.

### 2. Optimal C++ Solution

```cpp
// Forward declaration of guess API.
int guess(int num);

class Solution {
public:
    int guessNumber(int n) {
        int low = 1;
        int high = n;

        while (low <= high) {
            int mid = low + (high - low) / 2;
            int cmp = guess(mid);

            if (cmp == 0) {
                return mid;
            } else if (cmp < 0) {
                high = mid - 1;
            } else {
                low = mid + 1;
            }
        }

        return -1;
    }
};
```

### 3. Detailed Dry Run

**Input:** `n = 10`, `pick = 4`

- **Step 1:** `low = 1, high = 10` $\rightarrow$ `mid = 5`. `guess(5) = -1` (`5 > 4`) $\rightarrow$ `high = 4`.
- **Step 2:** `low = 1, high = 4` $\rightarrow$ `mid = 2`. `guess(2) = 1` (`2 < 4`) $\rightarrow$ `low = 3`.
- **Step 3:** `low = 3, high = 4` $\rightarrow$ `mid = 3`. `guess(3) = 1` (`3 < 4`) $\rightarrow$ `low = 4`.
- **Step 4:** `low = 4, high = 4` $\rightarrow$ `mid = 4`. `guess(4) = 0` $\rightarrow$ return `4`.

### 4. Why This Works

Each API response strictly partitions `[low, high]` around `mid`, shrinking the candidate set by half per query until `cmp == 0`.

### 5. Important Edge Cases

- **`n = 2^31 - 1`:** `low + (high - low) / 2` avoids overflow when `low` and `high` both exceed $2^{30}$.
- **Boundary picks (`pick = 1` or `pick = n`):** `while (low <= high)` handles single-element intervals cleanly.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(\log n)$ | At most $\lfloor \log_2 n \rfloor + 1$ calls to `guess()`. |
| **Space** | $O(1)$ | Constant scalar variables. |

&gt; **Interview Pattern:** Interactive Oracle Binary Search. Pay careful attention to the sign convention of the comparator (`-1` vs `+1` meaning "guess is too high" vs "target is higher").
