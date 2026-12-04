---
title: Koko Eating Bananas
order: 31
subsection: "Binary Search"
difficulty: Medium
leetcode: https://leetcode.com/problems/koko-eating-bananas/
tags: [dsa, cpp, faang-160, binary-search, arrays]
---

# LeetCode 875 — Koko Eating Bananas

**LeetCode:** [Koko Eating Bananas](https://leetcode.com/problems/koko-eating-bananas/)

## Problem

Koko loves to eat bananas. There are `n` piles of bananas, the $i$-th pile has `piles[i]` bananas. The guards have gone and will come back in `h` hours. Each hour, Koko chooses one pile and eats `k` bananas from it (if the pile has fewer than `k` bananas, she eats all of them and stops for that hour). Return the **minimum integer `k`** such that she can eat all the bananas within `h` hours.

**Example:**
```text
Input:  piles = {3, 6, 7, 11}, h = 8
Output: 4
Explanation: At speed k = 4, hours needed = ceil(3/4) + ceil(6/4) + ceil(7/4) + ceil(11/4) = 1 + 2 + 2 + 3 = 8 <= 8.
```

---

## Optimal Approach: Binary Search on Monotonic Answer Space `[1, max(piles)]`

### 1. Core Intuition

The eating speed `k` lies in `[1, max(piles)]`, and the feasibility predicate `canFinish(k)` (`sum((pile + k - 1) / k) <= h`) is **monotonically non-decreasing** (`false, ..., false, true, ..., true`):
1. Set `l = 1` and `r = *max_element(piles.begin(), piles.end())`.
2. For candidate speed `mid = l + (r - l) / 2`, compute total hours `hours += (p + mid - 1) / mid` using `long long` to prevent overflow.
3. If `hours <= h`, `mid` is feasible—record/keep it (`r = mid`) and search for a smaller valid speed; otherwise speed is too slow (`l = mid + 1`).

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
    static bool canFinish(const vector<int>& piles, int k, int h) {
        long long hours = 0;
        for (int p : piles) {
            hours += (p + k - 1) / k;
            if (hours > h) return false;
        }
        return true;
    }

public:
    int minEatingSpeed(vector<int>& piles, int h) {
        int l = 1;
        int r = *max_element(piles.begin(), piles.end());

        while (l < r) {
            int mid = l + (r - l) / 2;
            if (canFinish(piles, mid, h)) {
                r = mid;
            } else {
                l = mid + 1;
            }
        }

        return l;
    }
};
```

### 3. Detailed Dry Run

**Input:** `piles = {3, 6, 7, 11}`, `h = 8`

- Range `[1, 11]`: `mid = 6` $\rightarrow$ `1 + 1 + 2 + 2 = 6 <= 8` $\rightarrow$ `r = 6`.
- Range `[1, 6]`: `mid = 3` $\rightarrow$ `1 + 2 + 3 + 4 = 10 > 8` $\rightarrow$ `l = 4`.
- Range `[4, 6]`: `mid = 5` $\rightarrow$ `1 + 2 + 2 + 3 = 8 <= 8` $\rightarrow$ `r = 5`.
- Range `[4, 5]`: `mid = 4` $\rightarrow$ `1 + 2 + 2 + 3 = 8 <= 8` $\rightarrow$ `r = 4`.
- Loop ends (`l == r == 4`) $\rightarrow$ returns `4`.

**Final Output:** `4`

### 4. Why This Works

Using `(p + k - 1) / k` computes exact integer ceiling division $\lceil p / k \rceil$ without floating-point precision errors, and early-returning `if (hours > h)` avoids unnecessary iterations and `long long` overflow.

### 5. Important Edge Cases & Follow-Ups

- **`h == piles.size()` (`piles = {30, 11, 23, 4, 20}, h = 5`):** Koko must finish one pile per hour, so binary search converges directly to `max(piles) = 30`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \log M)$ | $O(\log M)$ binary search steps ($M = \max(\text{piles})$), each scanning $n$ piles in $O(n)$. |
| **Space** | $O(1)$ | Uses only scalar accumulators. |

> **Interview Pattern:** Binary Search on Answer Space (`(p + k - 1) / k`). Whenever you want the **minimum** parameter `k` satisfying a monotonic `feasible(k)` check, use `while (l < r)` with `feasible(mid) ? r = mid : l = mid + 1`.
