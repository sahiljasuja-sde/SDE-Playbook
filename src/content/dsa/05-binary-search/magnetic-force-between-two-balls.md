---
title: Magnetic Force Between Two Balls
order: 20
subsection: Binary Search
difficulty: Medium
leetcode: https://leetcode.com/problems/magnetic-force-between-two-balls/
tags: [dsa, cpp, binary-search, binary-search-on-answer, greedy, sorting]
---

# LeetCode 1552 — Magnetic Force Between Two Balls

**LeetCode:** [Magnetic Force Between Two Balls](https://leetcode.com/problems/magnetic-force-between-two-balls/)

## Problem

You have `n` empty baskets at integer coordinates given by `position`, and `m` balls. Distribute the `m` balls into `m` distinct baskets such that the **minimum magnetic force** (absolute distance `|x - y|`) between any two balls is **maximized**. Return that maximum minimum magnetic force.

**Example:**
```text
Input:  position = {1, 2, 3, 4, 7}, m = 3
Output: 3
Explanation: Place balls at positions 1, 4, and 7. Distances are |4 - 1| = 3 and |7 - 4| = 3.
```

---

## Optimal Approach: Sort + Binary Search on Minimum Distance (Aggressive Cows)

### 1. Core Intuition

This is the classic **Aggressive Cows** problem. First sort `position` in ascending order.

For any target minimum spacing `dist`:
- **Greedy Feasibility (`canPlace(dist)`):** Place the first ball at `position[0]` (always optimal since it maximizes remaining room to the right). Iterate through sorted `position` and place the next ball at the earliest basket satisfying `position[i] - lastPos >= dist`. Return `placed >= m`.
- **Binary Search (`TTT...FFF`):** Because we want the **largest** valid `dist`, use the upper midpoint `mid = low + (high - low + 1) / 2` with `if (canPlace(mid)) low = mid; else high = mid - 1;`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
    bool canPlace(const vector<int>& position, int minDist, int m) {
        int placed = 1;
        int lastPos = position[0];

        for (int i = 1; i < static_cast<int>(position.size()); ++i) {
            if (position[i] - lastPos >= minDist) {
                ++placed;
                lastPos = position[i];
                if (placed == m) return true;
            }
        }

        return false;
    }

public:
    int maxDistance(vector<int>& position, int m) {
        sort(position.begin(), position.end());

        int low = 1;
        int high = (position.back() - position.front()) / (m - 1);

        while (low < high) {
            int mid = low + (high - low + 1) / 2;

            if (canPlace(position, mid, m)) {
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

**Input:** `position = {1, 2, 3, 4, 7}`, `m = 3`  
**Bounds:** `low = 1`, `high = (7 - 1) / (3 - 1) = 3`

- **Step 1:** `mid = 1 + (3 - 1 + 1) / 2 = 2`.
  - Place at `1`, `3` (`3 - 1 >= 2`), `7` (`7 - 3 >= 2`) $\rightarrow$ `3 balls == 3` (`true`) $\rightarrow$ `low = 2`.
- **Step 2:** `low = 2, high = 3` $\rightarrow$ `mid = 2 + (3 - 2 + 1) / 2 = 3`.
  - Place at `1`, `4` (`4 - 1 >= 3`), `7` (`7 - 4 >= 3`) $\rightarrow$ `3 balls == 3` (`true`) $\rightarrow$ `low = 3`.
- **Termination:** `low == high == 3` $\rightarrow$ return `3`.

### 4. Why This Works

Tightening `high` to `(position.back() - position.front()) / (m - 1)` uses the pigeonhole principle: `m - 1` gaps cannot all be larger than the average span. Using the ceiling midpoint prevents infinite loops when `low = mid`.

### 5. Important Edge Cases

- **`m == 2`:** `high` equals `position.back() - position.front()`, placing balls at the two extreme endpoints.
- **Unsorted input array:** Always sort `position` before running the greedy placement check.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \log n + n \log D)$ | $O(n \log n)$ sort plus $O(\log D)$ binary search steps of $O(n)$ greedy scan ($D \le 10^9$). |
| **Space** | $O(1)$ | In-place sort and constant variables. |

&gt; **Interview Pattern:** Maximin Greedy Placement (`Aggressive Cows`). To **maximize the minimum** spacing between $m$ selected points on a line, sort coordinates and binary search `dist` using the upper midpoint `low + (high - low + 1) / 2`.
