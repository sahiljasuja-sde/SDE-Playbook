---
title: Capacity To Ship Packages Within D Days
order: 32
subsection: "Binary Search"
difficulty: Medium
leetcode: https://leetcode.com/problems/capacity-to-ship-packages-within-d-days/
tags: [dsa, cpp, faang-160, binary-search, greedy, arrays]
---

# LeetCode 1011 — Capacity To Ship Packages Within D Days

**LeetCode:** [Capacity To Ship Packages Within D Days](https://leetcode.com/problems/capacity-to-ship-packages-within-d-days/)

## Problem

A conveyor belt has packages with `weights[i]` that must be shipped in order within `days` days. Each day, we load the ship with consecutive packages up to its maximum weight capacity. Return the **least weight capacity** of the ship that will result in all packages being shipped within `days` days.

**Example:**
```text
Input:  weights = {1, 2, 3, 4, 5, 6, 7, 8, 9, 10}, days = 5
Output: 15
Explanation: With capacity 15, shipments split into {1..5}, {6,7}, {8}, {9}, {10} across 5 days.
```

---

## Optimal Approach: Binary Search on Capacity + Greedy Day Simulation

### 1. Core Intuition

Ship capacity `C` must be at least `max(weights)` (so the heaviest single package fits) and need never exceed `sum(weights)` (everything ships in 1 day):
1. Set `l = *max_element(weights.begin(), weights.end())` and `r = accumulate(weights.begin(), weights.end(), 0)`.
2. Write a greedy feasibility helper `canShip(weights, cap, maxDays)`:
   - Start `daysUsed = 1` and `currLoad = 0`.
   - For each `w` in `weights`: if `currLoad + w > cap`, increment `++daysUsed` and reset `currLoad = w`; otherwise `currLoad += w`.
   - Return `daysUsed <= maxDays`.
3. Binary search `[l, r)` (`while (l < r)`): if `canShip(..., mid, days)` is true, tighten `r = mid`; else `l = mid + 1`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

class Solution {
    static bool canShip(const vector<int>& weights, int cap, int maxDays) {
        int daysUsed = 1;
        int currLoad = 0;

        for (int w : weights) {
            if (currLoad + w > cap) {
                ++daysUsed;
                currLoad = w;
                if (daysUsed > maxDays) return false;
            } else {
                currLoad += w;
            }
        }

        return true;
    }

public:
    int shipWithinDays(vector<int>& weights, int days) {
        int l = *max_element(weights.begin(), weights.end());
        int r = accumulate(weights.begin(), weights.end(), 0);

        while (l < r) {
            int mid = l + (r - l) / 2;
            if (canShip(weights, mid, days)) {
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

**Input:** `weights = {3, 2, 2, 4, 1, 4}`, `days = 3`

- Bounds: `l = 4`, `r = 16`.
- `mid = 10`: `{3,2,2} (7)`, `{4,1,4} (9)` $\rightarrow$ `2 <= 3` days $\rightarrow$ `r = 10`.
- `mid = 7`: `{3,2,2} (7)`, `{4,1} (5)`, `{4} (4)` $\rightarrow$ `3 <= 3` days $\rightarrow$ `r = 7`.
- `mid = 5`: `{3,2} (5)`, `{2} (2)`, `{4,1} (5)`, `{4} (4)` $\rightarrow$ `4 > 3` days $\rightarrow$ `l = 6`.
- `mid = 6`: `{3,2} (5)`, `{2,4} (6)`, `{1,4} (5)` $\rightarrow$ `3 <= 3` days $\rightarrow$ `r = 6`.
- Loop ends (`l == r == 6`) $\rightarrow$ returns `6`.

**Final Output:** `6`

### 4. Why This Works

Because package order is fixed, greedily packing as many consecutive items as fit on the current day minimizes total days needed for any candidate capacity `C`, making `canShip(C)` strictly monotonic.

### 5. Important Edge Cases & Follow-Ups

- **`days == 1`:** `canShip` succeeds only at `r = sum(weights)`, returning the total sum.
- **Follow-up — Package reordering allowed:** Fixed-order greedy fails because the problem becomes 1D Bin Packing (NP-Hard).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \log(\Sigma w - \max w))$ | Binary searches the capacity range in $O(\log(\Sigma w))$ iterations, each taking $O(n)$. |
| **Space** | $O(1)$ | Uses only scalar counters. |

> **Interview Pattern:** Answer-Range Binary Search + Greedy Prefix Packing (`l = max(A), r = sum(A)`). Same template solves LC 410 (Split Array Largest Sum).
