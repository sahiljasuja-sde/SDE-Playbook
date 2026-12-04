---
title: Gas Station
order: 126
subsection: "Greedy"
difficulty: Medium
leetcode: https://leetcode.com/problems/gas-station/
tags: [dsa, cpp, faang-160, greedy, arrays]
---

# LeetCode 134 — Gas Station

**LeetCode:** [Gas Station](https://leetcode.com/problems/gas-station/)

## Problem

There are `n` gas stations along a circular route, where the amount of gas at the $i$-th station is `gas[i]`. You have a car with an unlimited gas tank and it costs `cost[i]` of gas to travel from the $i$-th station to its next `(i + 1) % n` station. Begin the journey with an empty tank at one of the gas stations. Return the **starting gas station's index** if you can travel around the circuit once in the clockwise direction, otherwise return `-1`. If there exists a solution, it is guaranteed to be unique.

**Example:**
```text
Input:  gas = {1, 2, 3, 4, 5}, cost = {3, 4, 5, 1, 2}
Output: 3
Explanation: Starting at index 3 yields net surpluses +3, +3, -2, -2, -2 -> tank stays >= 0 around the entire loop.
```

---

## Optimal Approach: Single-Pass Deficit-Reset Greedy ($O(1)$ Space)

### 1. Core Intuition

Two key invariants make a single linear scan exact:
1. **Global feasibility:** A full circular tour exists if and only if $\sum_{i=0}^{n-1} (\text{gas}[i] - \text{cost}[i]) \ge 0$.
2. **Prefix-failure elimination:** Suppose starting at `startStation` runs out of fuel (`currentTank < 0`) upon reaching station `i`. Could *any* intermediate station `k` (`startStation < k <= i`) reach `i + 1`? **No**—because you arrived at `k` with `currentTank >= 0` fuel to spare, so starting at `k` with `0` fuel leaves you even worse off at `i`! Therefore, discard every station in `[startStation, i]` at once and reset `startStation = i + 1` and `currentTank = 0`.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int canCompleteCircuit(vector<int>& gas, vector<int>& cost) {
        int n = static_cast<int>(gas.size());
        int totalSurplus = 0;
        int currentTank = 0;
        int startStation = 0;

        for (int i = 0; i < n; ++i) {
            int net = gas[i] - cost[i];
            totalSurplus += net;
            currentTank += net;

            if (currentTank < 0) {
                startStation = i + 1;
                currentTank = 0;
            }
        }

        return (totalSurplus >= 0) ? startStation : -1;
    }
};
```

### 3. Detailed Dry Run

**Input:** `gas = {1, 2, 3, 4, 5}`, `cost = {3, 4, 5, 1, 2}`

- `i = 0`: `net = -2`, `totalSurplus = -2`, `currentTank = -2 < 0` $\rightarrow$ `startStation = 1, currentTank = 0`.
- `i = 1`: `net = -2`, `totalSurplus = -4`, `currentTank = -2 < 0` $\rightarrow$ `startStation = 2, currentTank = 0`.
- `i = 2`: `net = -2`, `totalSurplus = -6`, `currentTank = -2 < 0` $\rightarrow$ `startStation = 3, currentTank = 0`.
- `i = 3`: `net = +3`, `totalSurplus = -3`, `currentTank = 3`.
- `i = 4`: `net = +3`, `totalSurplus = 0`, `currentTank = 6`.
- `totalSurplus = 0 >= 0` $\rightarrow$ returns `startStation = 3`.

**Final Output:** `3`

### 4. Why This Works

Since `totalSurplus >= 0` and `startStation` survives uninterrupted to index `n - 1` with `currentTank = S >= 0`, the deficit incurred across `[0, startStation - 1]` is `totalSurplus - S >= -S`, guaranteeing that the accumulated reserve `S` covers the wrap-around leg `[0, startStation - 1]`.

### 5. Important Edge Cases & Follow-Ups

- **Total gas strictly less than total cost (`gas = {2, 3, 4}, cost = {3, 4, 3}`):** `totalSurplus = -1 < 0`, returning `-1`.
- **Single station (`gas = {5}, cost = {4}`):** `totalSurplus = 1 >= 0`, returns `0`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass computing `totalSurplus` and `startStation` simultaneously. |
| **Space** | $O(1)$ | Tracks only three scalar integers (`totalSurplus`, `currentTank`, `startStation`). |

> **Interview Pattern:** Circular Net-Surplus + Prefix-Elimination Reset (`if (currentTank < 0) { start = i + 1; currentTank = 0; }`). No wrap-around second loop is needed once `totalSurplus >= 0` is verified.
