---
title: Minimum Speed to Arrive on Time
order: 21
subsection: Binary Search
difficulty: Medium
leetcode: https://leetcode.com/problems/minimum-speed-to-arrive-on-time/
tags: [dsa, cpp, binary-search, binary-search-on-answer, floating-point]
---

# LeetCode 1870 — Minimum Speed to Arrive on Time

**LeetCode:** [Minimum Speed to Arrive on Time](https://leetcode.com/problems/minimum-speed-to-arrive-on-time/)

## Problem

You are given a floating-point number `hour` representing the total time you have to reach the office, and an integer array `dist` where `dist[i]` is the distance of the `i`-th train ride. Each train departs only at an **integer hour**, so you must wait between rides `0` through `n - 2` (ceiling each travel time to the next integer), while the **final train `n - 1` does not require waiting**.

Return the **minimum positive integer speed** (`km/h`) needed to arrive on time, or `-1` if impossible.

**Example:**
```text
Input:  dist = {1, 3, 2}, hour = 2.7
Output: 3
Explanation: At speed 3: ceil(1/3) + ceil(3/3) + (2 / 3.0) = 1 + 1 + 0.6667 = 2.6667 <= 2.7.
```

---

## Optimal Approach: Binary Search on Speed (`[1, 10^7]`) with Exact Final Leg

### 1. Core Intuition

1. **Impossibility Check:** The first `n - 1` trains each take **at least `1` full hour** regardless of how fast the train moves (since the next train leaves at an integer hour), and the final `n`-th train takes strictly positive time `dist[n - 1] / speed > 0`. Thus, if `hour <= n - 1`, arriving on time is impossible—return `-1`.
2. **Upper Bound (`10^7`):** Problem constraints guarantee `dist[i] <= 10^5` and `hour` has at most 2 decimal places (`>= n - 1 + 0.01`). At speed `10^7`, the first `n - 1` trains take `1` hour each and the last train takes at most `10^5 / 10^7 = 0.01` hours, so `10^7` is always sufficient.
3. **Feasibility Check:** Sum integer ceilings `(dist[i] + speed - 1) / speed` for `0 <= i < n - 1`, then add `static_cast<double>(dist[n - 1]) / speed` for the last leg.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
    bool canArrive(const vector<int>& dist, int speed, double hour) {
        int n = static_cast<int>(dist.size());
        double totalTime = 0.0;

        // First n - 1 trains must round up to the next integer hour
        for (int i = 0; i < n - 1; ++i) {
            totalTime += (dist[i] + speed - 1) / speed;
        }

        // Last train does not wait for a connection
        totalTime += static_cast<double>(dist[n - 1]) / speed;

        return totalTime <= hour;
    }

public:
    int minSpeedOnTime(vector<int>& dist, double hour) {
        int n = static_cast<int>(dist.size());
        if (hour <= static_cast<double>(n - 1)) {
            return -1;
        }

        int low = 1;
        int high = 10000000;

        while (low < high) {
            int mid = low + (high - low) / 2;

            if (canArrive(dist, mid, hour)) {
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

**Input:** `dist = {1, 3, 2}`, `hour = 2.7` (`n = 3`)  
**Check:** `2.7 > 2.0` (possible). **Bounds:** `low = 1, high = 10^7`.

- **Speed `mid = 2`:** `ceil(1/2) + ceil(3/2) + 2/2.0 = 1 + 2 + 1.0 = 4.0 > 2.7` (`false`) $\rightarrow$ `low = 3`.
- **Speed `mid = 3`:** `ceil(1/3) + ceil(3/3) + 2/3.0 = 1 + 1 + 0.6667 = 2.6667 <= 2.7` (`true`) $\rightarrow$ `high = 3`.
- **Termination:** `low == high == 3` $\rightarrow$ return `3`.

### 4. Why This Works

Separating the `n - 1` integer-ceiled segments from the final floating-point segment preserves exactness and avoids floating-point division errors on the intermediate legs.

### 5. Important Edge Cases

- **`hour == n - 1` exactly:** e.g. `dist = {1, 1, 100000}, hour = 2.0` $\rightarrow$ `hour <= n - 1` catches this immediately and returns `-1`.
- **High-precision fractional tail:** `dist = {1, 1, 100000}, hour = 2.01` $\rightarrow$ requires `high = 10^7` (not `max(dist) = 10^5`!).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \log(10^7))$ | $\approx 24$ binary search iterations, each taking $O(n)$ time. |
| **Space** | $O(1)$ | Constant scalar variables. |

&gt; **Interview Pattern:** Binary Search on Answer with Boundary Exception. When the final step of a multi-stage process obeys a different rule (no rounding/waiting on the last leg), handle indices `0..n-2` in the loop and index `n-1` separately afterward.
