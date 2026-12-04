---
title: Capacity To Ship Packages Within D Days
order: 16
subsection: Binary Search
difficulty: Medium
leetcode: https://leetcode.com/problems/capacity-to-ship-packages-within-d-days/
tags: [dsa, cpp, binary-search, binary-search-on-answer, greedy]
---

# LeetCode 1011 — Capacity To Ship Packages Within D Days

**LeetCode:** [Capacity To Ship Packages Within D Days](https://leetcode.com/problems/capacity-to-ship-packages-within-d-days/)

## Problem

A conveyor belt has packages that must be shipped from one port to another within `days` days. The `i`-th package has a weight of `weights[i]`. Each day, we load the ship with packages on the conveyor belt in the given order without exceeding the ship's maximum weight capacity.

Return the **least weight capacity** of the ship that will result in all the packages being shipped within `days` days.

**Example:**
```text
Input:  weights = {1, 2, 3, 4, 5, 6, 7, 8, 9, 10}, days = 5
Output: 15
Explanation:
Day 1: 1, 2, 3, 4, 5 (15) | Day 2: 6, 7 (13) | Day 3: 8 (8) | Day 4: 9 (9) | Day 5: 10 (10).
```

---

## Optimal Approach: Binary Search on Ship Capacity (`[max(weights), sum(weights)]`)

### 1. Core Intuition

Define the exact search space `[low, high]`:
- **Lower Bound (`low = max(weights)`):** Packages cannot be split, so the ship must at least carry the single heaviest package.
- **Upper Bound (`high = sum(weights)`):** Carrying all packages in a single day requires capacity equal to their total sum.

For any candidate capacity `mid`, greedily pack consecutive weights onto the current day until the next package would exceed `mid`, at which point start a new day. If `requiredDays <= days`, `mid` is feasible (`high = mid`); otherwise increase capacity (`low = mid + 1`).

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

class Solution {
    bool canShip(const vector<int>& weights, int capacity, int days) {
        int requiredDays = 1;
        int currentLoad = 0;

        for (int w : weights) {
            if (currentLoad + w > capacity) {
                ++requiredDays;
                currentLoad = w;
                if (requiredDays > days) return false;
            } else {
                currentLoad += w;
            }
        }

        return true;
    }

public:
    int shipWithinDays(vector<int>& weights, int days) {
        int low = *max_element(weights.begin(), weights.end());
        int high = accumulate(weights.begin(), weights.end(), 0);

        while (low < high) {
            int mid = low + (high - low) / 2;

            if (canShip(weights, mid, days)) {
                high = mid;
            } else {
                low = mid + 1;
            }
        }

        return low;
    }
};
```

### 3. Detailed Dry Run

**Input:** `weights = {1, 2, 3, 4, 5, 6, 7, 8, 9, 10}`, `days = 5`  
**Bounds:** `low = 10, high = 55`

- **Step 1:** `mid = 32` $\rightarrow$ packs `{1..7}=28`, `{8..10}=27` $\rightarrow$ `2 days <= 5` $\rightarrow$ `high = 32`.
- **Step 2:** `mid = 21` $\rightarrow$ `{1..6}=21`, `{7,8}=15`, `{9,10}=19` $\rightarrow$ `3 days <= 5` $\rightarrow$ `high = 21`.
- **Step 3:** `mid = 15` $\rightarrow$ `{1..5}=15`, `{6,7}=13`, `{8}=8`, `{9}=9`, `{10}=10` $\rightarrow$ `5 days <= 5` $\rightarrow$ `high = 15`.
- **Step 4:** `mid = 12` $\rightarrow$ takes `6 days > 5` $\rightarrow$ `low = 13`.
- **Step 5:** `mid = 14` $\rightarrow$ takes `6 days > 5` $\rightarrow$ `low = 15`.
- **Termination:** `low == high == 15` $\rightarrow$ return `15`.

### 4. Why This Works

Greedy sequential packing minimizes the number of days required for any fixed capacity `C`. Since increasing `C` never increases `requiredDays`, `canShip(C)` is strictly monotonic on `[max(weights), sum(weights)]`.

### 5. Important Edge Cases

- **`days == 1`:** `canShip` succeeds only when `capacity == sum(weights)`, converging to `high`.
- **`days == weights.size()`:** Every package gets its own day, converging to `max(weights)`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \log(\Sigma w))$ | $O(n)$ greedy check repeated $O(\log(\sum weights - \max weights))$ times. |
| **Space** | $O(1)$ | Constant scalar accumulators. |

&gt; **Interview Pattern:** Contiguous Partition Capacity Search (`[max, sum]`). Whenever an ordered array must be partitioned into at most $D$ contiguous chunks without exceeding a threshold $C$, search $C \in [\max(A), \sum A]$.
