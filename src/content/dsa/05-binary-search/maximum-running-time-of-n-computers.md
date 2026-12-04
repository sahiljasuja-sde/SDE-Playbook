---
title: Maximum Running Time of N Computers
order: 22
subsection: Binary Search
difficulty: Hard
leetcode: https://leetcode.com/problems/maximum-running-time-of-n-computers/
tags: [dsa, cpp, binary-search, binary-search-on-answer, greedy]
---

# LeetCode 2141 — Maximum Running Time of N Computers

**LeetCode:** [Maximum Running Time of N Computers](https://leetcode.com/problems/maximum-running-time-of-n-computers/)

## Problem

You have `n` computers and an integer array `batteries` where `batteries[i]` is the number of minutes the `i`-th battery can run a computer. You want to run all `n` computers **simultaneously** for as many minutes as possible. You can swap batteries instantaneously at any integer minute, and each battery can power at most one computer at any moment.

Return the **maximum number of minutes** you can run all `n` computers simultaneously.

**Example:**
```text
Input:  n = 2, batteries = {3, 3, 3}
Output: 4
Explanation: Run both computers for 2 minutes using batteries 0 and 1 (remaining {1, 1, 3}), swap battery 1 with 2 for 1 minute ({1, 0, 2}), then swap battery 0 with 1 for 1 minute ({0, 0, 1}). Total = 4 minutes.
```

---

## Optimal Approach: Binary Search on Simultaneous Runtime `T` with Capacity Capping

### 1. Core Intuition

Suppose we want to run `n` computers simultaneously for `T` minutes. That requires `n * T` total computer-minutes of power.

How much useful energy can battery `b` contribute toward a `T`-minute run?
- At most `min(b, T)` minutes! Why? Because a single battery can never power two computers at once, so any charge above `T` minutes (`b > T`) sits unused after minute `T`.
- Conversely, if $\sum_{b} \min(b, T) \ge n \cdot T$, we can schedule the batteries (placing all batteries with `b >= T` permanently on dedicated computers and slicing the remaining smaller batteries across the remaining computers without overlap) to run all `n` computers for `T` minutes!

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

class Solution {
    bool canRun(int n, const vector<int>& batteries, long long targetTime) {
        long long usableEnergy = 0;
        long long needed = 1LL * n * targetTime;

        for (int b : batteries) {
            usableEnergy += min<long long>(b, targetTime);
            if (usableEnergy >= needed) return true;
        }

        return false;
    }

public:
    long long maxRunTime(int n, vector<int>& batteries) {
        long long totalEnergy = accumulate(batteries.begin(), batteries.end(), 0LL);
        long long low = 1;
        long long high = totalEnergy / n;

        while (low < high) {
            long long mid = low + (high - low + 1) / 2;

            if (canRun(n, batteries, mid)) {
                low = mid;
            } else {
                high = mid - 1;
            }
        }

        return low;
    }
};
```

### 3. Detailed Dry Run

**Input:** `n = 2`, `batteries = {3, 3, 3}`  
**Bounds:** `totalEnergy = 9`, `low = 1`, `high = 9 / 2 = 4`

- **Step 1:** `mid = 1 + (4 - 1 + 1) / 2 = 3`.
  - `usableEnergy = min(3,3) + min(3,3) + min(3,3) = 9 >= 2 * 3 = 6` (`true`) $\rightarrow$ `low = 3`.
- **Step 2:** `low = 3, high = 4` $\rightarrow$ `mid = 3 + (4 - 3 + 1) / 2 = 4`.
  - `usableEnergy = min(3,4) + min(3,4) + min(3,4) = 9 >= 2 * 4 = 8` (`true`) $\rightarrow$ `low = 4`.
- **Termination:** `low == high == 4` $\rightarrow$ return `4`.

### 4. Why This Works

Any battery with $b \ge T$ powers one computer for the entire duration $T$, reducing the problem to $n' = n - k$ computers with batteries all strictly smaller than $T$. Since their sum is at least $n' \cdot T$ and every individual battery is $&lt; T$, wrapping them around $n'$ time slots of length $T$ guarantees no battery is ever used simultaneously on two computers.

### 5. Important Edge Cases

- **One huge battery + small batteries:** `n = 2, batteries = {100, 1, 1}` $\rightarrow$ `high = 102 / 2 = 51`, `canRun(2)` caps `100` to `2`, giving `2 + 1 + 1 = 4 >= 4` (`true`), while `canRun(3)` gives `3 + 1 + 1 = 5 < 6` (`false`), correctly returning `2`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(m \log(\Sigma b / n))$ | Where $m = \text{batteries.size()}$ and $\Sigma b \le 10^{14}$ ($\le 47$ iterations). |
| **Space** | $O(1)$ | Constant `long long` accumulators. |

&gt; **Interview Pattern:** Capped Resource Pooling (`sum(min(item, T)) >= N * T`). Whenever resources can be freely preempted/swapped across $N$ parallel consumers but each resource has a concurrency limit of 1 per unit time, cap each resource's contribution at `T`.
