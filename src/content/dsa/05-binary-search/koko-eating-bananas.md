---
title: Koko Eating Bananas
order: 15
subsection: Binary Search
difficulty: Medium
leetcode: https://leetcode.com/problems/koko-eating-bananas/
tags: [dsa, cpp, binary-search, binary-search-on-answer, array]
---

# LeetCode 875 — Koko Eating Bananas

**LeetCode:** [Koko Eating Bananas](https://leetcode.com/problems/koko-eating-bananas/)

## Problem

Koko loves to eat bananas. There are `n` piles of bananas, the `i`-th pile has `piles[i]` bananas. The guards have gone and will come back in `h` hours.

Koko can decide her bananas-per-hour eating speed of `k`. Each hour, she chooses some pile of bananas and eats `k` bananas from that pile. If the pile has less than `k` bananas, she eats all of them instead and will not eat any more bananas during this hour.

Return the **minimum integer `k`** such that she can eat all the bananas within `h` hours.

**Example:**
```text
Input:  piles = {3, 6, 7, 11}, h = 8
Output: 4
Explanation: At speed k = 4, hours needed = ceil(3/4) + ceil(6/4) + ceil(7/4) + ceil(11/4) = 1 + 2 + 2 + 3 = 8 <= 8.
```

---

## Optimal Approach: Binary Search on Eating Speed (`[1, max(piles)]`)

### 1. Core Intuition

Eating speed `k` exhibits strict monotonicity:
- Increasing `k` **decreases or keeps equal** the total hours needed to finish all piles.
- Decreasing `k` **increases or keeps equal** the total hours needed.

This defines a monotonic boolean predicate `canFinish(k)` (`FFF...TTT`):
1. **Search Bounds:** The slowest possible speed is `low = 1`, and the fastest speed ever needed is `high = max(piles)` (since eating faster than the largest pile still takes 1 hour per pile, and `h >= piles.size()` is guaranteed).
2. **Feasibility Check:** For candidate speed `mid`, pile `p` takes $\lceil p / \text{mid} \rceil = \lfloor (p + \text{mid} - 1) / \text{mid} \rfloor$ hours. Sum across all piles and check `totalHours <= h`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
    bool canFinish(const vector<int>& piles, int speed, int h) {
        long long totalHours = 0;
        for (int bananas : piles) {
            totalHours += (bananas + speed - 1) / speed;
            if (totalHours > h) return false;
        }
        return true;
    }

public:
    int minEatingSpeed(vector<int>& piles, int h) {
        int low = 1;
        int high = *max_element(piles.begin(), piles.end());

        while (low < high) {
            int mid = low + (high - low) / 2;

            if (canFinish(piles, mid, h)) {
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

**Input:** `piles = {3, 6, 7, 11}`, `h = 8` (`low = 1, high = 11`)

- **Step 1:** `mid = 1 + (11 - 1) / 2 = 6`.
  - Hours: $\lceil 3/6 \rceil + \lceil 6/6 \rceil + \lceil 7/6 \rceil + \lceil 11/6 \rceil = 1 + 1 + 2 + 2 = 6 \le 8$ (`true`) $\rightarrow$ `high = 6`.
- **Step 2:** `low = 1, high = 6` $\rightarrow$ `mid = 3`.
  - Hours: $\lceil 3/3 \rceil + \lceil 6/3 \rceil + \lceil 7/3 \rceil + \lceil 11/3 \rceil = 1 + 2 + 3 + 4 = 10 &gt; 8$ (`false`) $\rightarrow$ `low = 4`.
- **Step 3:** `low = 4, high = 6` $\rightarrow$ `mid = 5`.
  - Hours: $1 + 2 + 2 + 3 = 8 \le 8$ (`true`) $\rightarrow$ `high = 5`.
- **Step 4:** `low = 4, high = 5` $\rightarrow$ `mid = 4`.
  - Hours: $1 + 2 + 2 + 3 = 8 \le 8$ (`true`) $\rightarrow$ `high = 4`.
- **Termination:** `low == high == 4` $\rightarrow$ return `4`.

### 4. Why This Works

Because `canFinish(k)` transitions monotonically from `false` to `true` as `k` increases from `1` to `max(piles)`, Template 2 (`while (low < high)`) converges to the smallest feasible speed `k`.

### 5. Important Edge Cases

- **`totalHours` 32-bit overflow:** When `piles.size() = 10^4`, `piles[i] = 10^9`, and `mid = 1`, `totalHours` reaches $10^{13} &gt; \text{INT\_MAX}$; using `long long` plus early exit `if (totalHours > h) return false;` prevents overflow.
- **`bananas + speed - 1` overflow:** Since `piles[i] <= 10^9` and `speed <= 10^9`, their sum is at most $2 \times 10^9 &lt; \text{INT\_MAX}$ (safe in 32-bit `int`).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \log M)$ | Where $n$ is `piles.size()` and $M = \max(\text{piles}) \le 10^9$ ($\le 30$ binary search iterations). |
| **Space** | $O(1)$ | Constant scalar variables. |

&gt; **Interview Pattern:** Binary Search on Answer (Minimize Rate/Speed). Whenever increasing a rate $k$ monotonically decreases completion time, binary search $k \in [1, \max(\text{work})]$ using integer ceiling division `(work + k - 1) / k`.
