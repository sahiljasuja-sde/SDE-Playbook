---
title: Two City Scheduling
order: 133
subsection: "Greedy"
difficulty: Medium
leetcode: https://leetcode.com/problems/two-city-scheduling/
tags: [dsa, cpp, faang-160, greedy, sorting]
---

# LeetCode 1029 — Two City Scheduling

**LeetCode:** [Two City Scheduling](https://leetcode.com/problems/two-city-scheduling/)

## Problem

A company is planning to interview `2n` people. Given the array `costs` where `costs[i] = [aCost_i, bCost_i]`, the cost of flying the $i$-th person to city `a` is `aCost_i`, and the cost of flying the $i$-th person to city `b` is `bCost_i`. Return the **minimum cost** to fly every person to a city such that **exactly `n` people** arrive in each city.

**Example:**
```text
Input:  costs = {{10, 20}, {30, 200}, {400, 50}, {30, 20}}
Output: 110
Explanation: Send {30, 200} (-170 diff) and {10, 20} (-10 diff) to City A; send {30, 20} (+10) and {400, 50} (+350) to City B -> 30 + 10 + 20 + 50 = 110.
```

---

## Optimal Approach: Opportunity-Cost Differential Sorting Greedy

### 1. Core Intuition

Imagine initially sending all `2n` people to City B at baseline cost $\sum bCost_i$. Switching person `i` from City B to City A changes the total bill by the **opportunity-cost delta**:
$$\Delta_i = \text{aCost}_i - \text{bCost}_i$$
To minimize total cost while switching **exactly `n` people** to City A, pick the `n` people with the **smallest (most negative) $\Delta_i = \text{aCost}_i - \text{bCost}_i$**:
1. Sort `costs` ascending by `(x[0] - x[1]) < (y[0] - y[1])`.
2. Send indices `0 .. n - 1` to City A (`total += costs[i][0]`) and indices `n .. 2n - 1` to City B (`total += costs[i][1]`).

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int twoCitySchedCost(vector<vector<int>>& costs) {
        sort(costs.begin(), costs.end(),
             [](const vector<int>& a, const vector<int>& b) {
                 return (a[0] - a[1]) < (b[0] - b[1]);
             });

        int n = static_cast<int>(costs.size()) / 2;
        int totalCost = 0;

        for (int i = 0; i < n; ++i) {
            totalCost += costs[i][0] + costs[i + n][1];
        }

        return totalCost;
    }
};
```

### 3. Detailed Dry Run

**Input:** `costs = {{10, 20}, {30, 200}, {400, 50}, {30, 20}}` (`n = 2`)

- Deltas `(aCost - bCost)`:
  - `{30, 200}` $\rightarrow$ `-170`
  - `{10, 20}` $\rightarrow$ `-10`
  - `{30, 20}` $\rightarrow$ `+10`
  - `{400, 50}` $\rightarrow$ `+350`
- Sorted order: `{{30, 200}, {10, 20}, {30, 20}, {400, 50}}`.
- `i = 0`: `30 + 20 = 50`.
- `i = 1`: `10 + 50 = 60`.
- `totalCost = 50 + 60 = 110`.

**Final Output:** `110`

### 4. Why This Works

Sorting by relative savings `aCost - bCost` (rather than raw `aCost` or `bCost` individually) captures the true marginal impact of assigning person `i` to City A instead of City B.

### 5. Important Edge Cases & Follow-Ups

- **One city is cheaper for everyone (`costs = {{100, 10}, {200, 20}}`):** Deltas are `+90` and `+180`; `{100, 10}` still goes to City A (`+90 < +180`) to minimize the unavoidable penalty of filling City A's quota.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \log n)$ | Sorting `2n` entries takes $O(n \log n)$, followed by an $O(n)$ summation pass. |
| **Space** | $O(\log n)$ | Auxiliary recursion stack space used by `std::sort`. |

> **Interview Pattern:** Opportunity-Cost Delta Sorting (`(aCost - bCost)` comparator). Whenever partitioning items between two fixed-quota buckets, sort by the signed cost difference between Bucket 1 and Bucket 2.
