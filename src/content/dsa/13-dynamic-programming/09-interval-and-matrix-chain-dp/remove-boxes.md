---
title: Remove Boxes
order: 1079
difficulty: Hard
leetcode: https://leetcode.com/problems/remove-boxes/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, interval-dp, memoization]
subsection: "Dynamic Programming - Interval and Matrix Chain DP"
---

# LeetCode 546 — Remove Boxes

**LeetCode:** [Remove Boxes](https://leetcode.com/problems/remove-boxes/)

## Problem

You are given a row of colored `boxes`, represented by positive integers. In each round, you may select any contiguous run of `k` boxes sharing the same color and remove them to earn `k * k` points, causing the remaining boxes to shift together. Return the maximum total points obtainable by removing all boxes.

**Example:**
```text
Input:  boxes = {1, 3, 2, 2, 2, 3, 4, 3, 1}
Output: 23
Explanation: Remove {2,2,2} (+9) -> remove {4} (+1) -> remove {3,3,3} (+9) -> remove {1,1} (+4) = 23.
```

---

## Optimal Approach: Trailing-Carry 3D Interval Memoization ($O(n^4)$)

### 1. Core Intuition

Standard 2D interval DP `dp[l][r]` fails because clearing middle boxes can merge non-adjacent boxes of the same color (e.g., `1 ... 1`). Augment the interval state with a **trailing carry counter `k`**:
- **`dfs(l, r, k)`**: Maximum points obtainable from `boxes[l .. r]` assuming **`k` extra boxes identical in color to `boxes[r]`** are already attached immediately to the right of `r` (so removing `boxes[r]` together with those `k` boxes yields `(k + 1)^2` points).
- **Trailing block compression:** First decrement `r` and increment `k` while `l < r && boxes[r - 1] == boxes[r]` so `boxes[r]` represents the entire contiguous right-end group of size `k + 1`.
- **Two transitions:**
  1. **Remove `boxes[r]` and its `k` attached copies immediately:**
     $$\text{ans} = \text{dfs}(l,\; r - 1,\; 0) + (k + 1)^2$$
  2. **Hold `boxes[r]` to merge with an earlier matching box `boxes[m] == boxes[r]` (`l <= m < r`):** Clear the intervening sub-interval `[m + 1, r - 1]` first, uniting `boxes[m]` with all `k + 1` copies of `boxes[r]`:
     $$\text{ans} = \max_{l \le m < r,\; \text{boxes}[m] == \text{boxes}[r]} \Big(\text{dfs}(m + 1,\; r - 1,\; 0) + \text{dfs}(l,\; m,\; k + 1)\Big)$$

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <cstring>
#include <vector>
using namespace std;

class Solution {
    int memo[100][100][100];
    vector<int> b;

    int dfs(int l, int r, int k) {
        if (l > r) {
            return 0;
        }

        int origR = r;
        int origK = k;
        if (memo[l][origR][origK] != -1) {
            return memo[l][origR][origK];
        }

        // Merge contiguous identical boxes at the right boundary into k
        while (l < r && b[r - 1] == b[r]) {
            --r;
            ++k;
        }

        // Option 1: Cash in the (k + 1) matching boxes now
        int best = dfs(l, r - 1, 0) + (k + 1) * (k + 1);

        // Option 2: Clear [m + 1, r - 1] so boxes[m] merges with the (k + 1) boxes
        for (int m = l; m < r; ++m) {
            if (b[m] == b[r]) {
                best = max(best, dfs(m + 1, r - 1, 0) + dfs(l, m, k + 1));
            }
        }

        return memo[l][origR][origK] = best;
    }

public:
    int removeBoxes(vector<int>& boxes) {
        b = boxes;
        memset(memo, -1, sizeof(memo));
        return dfs(0, static_cast<int>(b.size()) - 1, 0);
    }
};
```

### 3. Detailed Dry Run

**Input:** `boxes = {1, 3, 2, 2, 2, 3, 4, 3, 1}` (`n = 9`)

- `dfs(0, 8, 0)`: `b[0] == b[8] == 1` $\rightarrow$ `m = 0` splits into `dfs(1, 7, 0) + dfs(0, 0, 1)`.
  - `dfs(0, 0, 1)` = `2 * 2 = 4`.
  - Inside `dfs(1, 7, 0)` (`{3, 2, 2, 2, 3, 4, 3}`):
    - `m = 5` (`b[5] == 3`) clears `{4}` (`+1`) and merges `{3, 3}` (`k = 1`).
    - `m = 1` (`b[1] == 3`) clears `{2, 2, 2}` (`+9`) and merges `{3, 3, 3}` (`3 * 3 = 9`).
- Total = `4 + 1 + 9 + 9 = 23`.

**Final Output:** `23`

### 4. Why This Works

Carrying `k` extra identical boxes on the right boundary restores the Markov property when non-adjacent matching elements merge after intermediate elements are deleted.

### 5. Important Edge Cases & Follow-Ups

- **Memoization key `(l, origR, origK)`:** Always cache using the *input* `(l, origR, origK)` before the `while (l < r && b[r - 1] == b[r])` compression loop so repeated calls with the same arguments hit the cache in $O(1)$.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n^4)$ | $O(n^3)$ reachable `(l, r, k)` states, each scanning up to $O(n)$ matching indices `m` ($n \le 100$). |
| **Space** | $O(n^3)$ | Fixed `100 x 100 x 100` memoization table. |

> **Interview Pattern:** Context-Augmented Interval DP (`dp[l][r][trailingSameCount]`). Add a 3rd boundary-carry state whenever deleting an interior segment merges identical elements from both ends.
