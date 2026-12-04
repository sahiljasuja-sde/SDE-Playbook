---
title: Gas Station – LeetCode 134 (Medium)
order: 4
subsection: DSA
---

# Gas Station – LeetCode 134 (Medium)

* **LeetCode Link:** [LeetCode 134 – Gas Station](https://leetcode.com/problems/gas-station/)
* **Section & Pattern:** Pattern 5 – Greedy Algorithms | Net-Gain Surplus & Start-Index Reset
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Meta, Microsoft, Google, Apple, Bloomberg, Uber

---

## 1. Problem Statement
There are `n` gas stations along a **circular route**, where the amount of gas at the `i`-th station is `gas[i]`.

You have a car with an **unlimited gas tank** and it costs `cost[i]` of gas to travel from the `i`-th station to its next `(i + 1)`-th station (`(n - 1) -> 0`). You begin the journey with an **empty tank** at one of the gas stations.

Given two integer arrays `gas` and `cost`, **return the starting gas station's index if you can travel around the circuit once in the clockwise direction, otherwise return `-1`**. If there exists a solution, it is **guaranteed to be unique**.

### Examples
* **Example 1:** `gas = [1,2,3,4,5], cost = [3,4,5,1,2]`
  * Starting at station `3`: tank goes `0 + 4 - 1 = 3` (to 4) $\to$ `3 + 5 - 2 = 6` (to 0) $\to$ `6 + 1 - 3 = 4` (to 1) $\to$ `4 + 2 - 4 = 2` (to 2) $\to$ `2 + 3 - 5 = 0` (back to 3)! Output: **`3`**.
* **Example 2:** `gas = [2,3,4], cost = [3,4,3]` $\rightarrow$ Total gas `9 < total cost 10` $\rightarrow$ Output: **`-1`**.

---

## 2. Key Intuition: Two Facts Guaranteeing an $O(N)$ Single-Pass Solution

1. **Global Feasibility (`totalSurplus >= 0`):** A full circular tour is possible **if and only if** $\sum_{i=0}^{n-1} (\text{gas}[i] - \text{cost}[i]) \ge 0$. If `totalSurplus < 0`, return `-1`.
2. **Candidate Start Pruning (`currSurplus < 0`):** Suppose starting at `start` and advancing station by station causes `currSurplus` to drop below `0` at station `i` (meaning you cannot reach `i + 1` from `start`). Then **no station `k` in `[start .. i]` can be a valid start**, because arriving at `k` from `start` started with non-negative fuel (`>= 0`), so starting fresh at `k` with `0` fuel would run out of gas at or before `i`!
   * Therefore, set `start = i + 1;` and `currSurplus = 0;`.
   * Because `totalSurplus >= 0` overall, the final `start` after scanning `0 .. n - 1` is guaranteed to succeed all the way around!

---

## 3. Detailed Step-by-Step Walkthrough

Consider `gas = [1,2,3,4,5], cost = [3,4,5,1,2]` (net gains `[-2, -2, -2, +3, +3]`, total `+1 >= 0`):
* `i = 0` (`-2`): `curr = -2 < 0` $\to$ `start = 1, curr = 0`.
* `i = 1` (`-2`): `curr = -2 < 0` $\to$ `start = 2, curr = 0`.
* `i = 2` (`-2`): `curr = -2 < 0` $\to$ `start = 3, curr = 0`.
* `i = 3` (`+3`): `curr = 3 >= 0` (`start` stays `3`).
* `i = 4` (`+3`): `curr = 6 >= 0` (`start` stays `3`).
* `totalSurplus = 1 >= 0` $\to$ return **`3`**.

---

## 4. C++ Solution ($O(N)$ Time, $O(1)$ Space)

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int canCompleteCircuit(vector<int>& gas, vector<int>& cost) {
        int n = static_cast<int>(gas.size());
        long long totalSurplus = 0;
        long long currSurplus = 0;
        int startStation = 0;

        for (int i = 0; i < n; ++i) {
            long long delta = static_cast<long long>(gas[i]) - cost[i];
            totalSurplus += delta;
            currSurplus += delta;

            if (currSurplus < 0) {
                startStation = i + 1;
                currSurplus = 0;
            }
        }

        return (totalSurplus >= 0) ? startStation : -1;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N)$ — single linear pass across gas and cost.

**Space Complexity:** $O(1)$ — uses only constant scalar accumulators.

## 6. Common Mistakes to Avoid

Forgetting the totalSurplus >= 0 check at the end: Even if startStation ends at some index s, s could still fail when wrapping around from n - 1 back to s - 1 if total gas across the circuit is less than total cost.

## 7. Interview Follow-Ups & Q&A

**Q:** Why does a valid startStation never need a second pass around the array to verify?

**A:** Because every discarded segment [prevStart .. failIdx] had negative net surplus (< 0), and totalSurplus >= 0 implies the suffix [startStation .. n - 1] has surplus large enough to absorb the deficit of every earlier prefix!
---
