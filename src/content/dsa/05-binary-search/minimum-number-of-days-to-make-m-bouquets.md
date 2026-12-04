---
title: Minimum Number of Days to Make m Bouquets
order: 18
subsection: Binary Search
difficulty: Medium
leetcode: https://leetcode.com/problems/minimum-number-of-days-to-make-m-bouquets/
tags: [dsa, cpp, binary-search, binary-search-on-answer, greedy]
---

# LeetCode 1482 — Minimum Number of Days to Make m Bouquets

**LeetCode:** [Minimum Number of Days to Make m Bouquets](https://leetcode.com/problems/minimum-number-of-days-to-make-m-bouquets/)

## Problem

You are given an integer array `bloomDay`, an integer `m`, and an integer `k`. You want to make `m` bouquets, where each bouquet requires `k` **adjacent** flowers from the garden. The `i`-th flower blooms on day `bloomDay[i]`.

Return the **minimum number of days** you need to wait to be able to make `m` bouquets, or `-1` if it is impossible.

**Example:**
```text
Input:  bloomDay = {1, 10, 3, 10, 2}, m = 3, k = 1
Output: 3
Explanation: By day 3, flowers at indices 0, 2, and 4 have bloomed, forming 3 single-flower bouquets.
```

---

## Optimal Approach: Binary Search on Day with Adjacent Run Counting

### 1. Core Intuition

1. **Impossibility Guard:** Making `m` bouquets of `k` flowers requires `m * k` total flowers. If `1LL * m * k > bloomDay.size()`, return `-1` immediately.
2. **Search Space:** `[min(bloomDay), max(bloomDay)]`.
3. **Predicate `canMake(day)`:** Scan `bloomDay` while tracking consecutive bloomed flowers (`bloomDay[i] <= day`):
   - Increment `consecutive`; whenever `consecutive == k`, increment `bouquets` and reset `consecutive = 0`.
   - If `bloomDay[i] > day`, adjacency breaks, so reset `consecutive = 0`.
   - Return `bouquets >= m`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
    bool canMake(const vector<int>& bloomDay, int day, int m, int k) {
        int bouquets = 0;
        int consecutive = 0;

        for (int b : bloomDay) {
            if (b <= day) {
                if (++consecutive == k) {
                    ++bouquets;
                    consecutive = 0;
                    if (bouquets >= m) return true;
                }
            } else {
                consecutive = 0;
            }
        }

        return false;
    }

public:
    int minDays(vector<int>& bloomDay, int m, int k) {
        if (1LL * m * k > static_cast<long long>(bloomDay.size())) {
            return -1;
        }

        auto [minIt, maxIt] = minmax_element(bloomDay.begin(), bloomDay.end());
        int low = *minIt;
        int high = *maxIt;

        while (low < high) {
            int mid = low + (high - low) / 2;

            if (canMake(bloomDay, mid, m, k)) {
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

**Input:** `bloomDay = {7, 7, 7, 7, 12, 7, 7}`, `m = 2, k = 3`  
**Check:** `2 * 3 = 6 <= 7` (possible). **Bounds:** `low = 7, high = 12`.

- **Step 1:** `mid = 9` $\rightarrow$ bloomed mask `{T, T, T, T, F, T, T}`:
  - Indices `0..2` form bouquet 1; index `3` gives `consecutive = 1`; index `4` (`12 > 9`) resets `consecutive = 0`; indices `5..6` give `consecutive = 2`. Total `1 < 2` (`false`) $\rightarrow$ `low = 10`.
- **Step 2:** `mid = 11` $\rightarrow$ same mask, `1 < 2` (`false`) $\rightarrow$ `low = 12`.
- **Termination:** `low == high == 12` $\rightarrow$ return `12`.

### 4. Why This Works

Waiting more days only adds bloomed flowers and never removes existing ones, so `canMake(day)` is monotonically non-decreasing. Greedily harvesting every contiguous block of `k` bloomed flowers as soon as it completes maximizes the bouquet count for any fixed day.

### 5. Important Edge Cases

- **`m * k` integer overflow:** Both `m` and `k` can be up to $10^5$, so `m * k` reaches $10^{10} &gt; \text{INT\_MAX}$—multiplying with `1LL` avoids signed overflow.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \log(\max D))$ | $O(n)$ scan per binary search iteration over `bloomDay` range ($D \le 10^9$). |
| **Space** | $O(1)$ | Constant scalar variables. |

&gt; **Interview Pattern:** Binary Search on Time + Greedy Adjacency Reset. When forming disjoint adjacent groups of size `k` after threshold time `T`, reset the running streak counter to `0` either upon completing a group or encountering an unready element.
