---
title: Dungeon Game
order: 1023
difficulty: Hard
leetcode: https://leetcode.com/problems/dungeon-game/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, grid-dp]
subsection: "Dynamic Programming - Grid and Matrix DP"
---

# LeetCode 174 — Dungeon Game

**LeetCode:** [Dungeon Game](https://leetcode.com/problems/dungeon-game/)

## Problem

The demons had captured the princess and imprisoned her in **the bottom-right corner** (`dungeon[m - 1][n - 1]`) of a `m x n` dungeon. The knight starts in the **top-left room** (`dungeon[0][0]`) and can only move **rightward** or **downward** in each step. Each room contains either demons (negative integers), empty space (`0`), or magic orbs (positive integers). If at any point the knight's health point drops to **`0` or below**, he dies immediately. Return *the knight's minimum initial health so that he can rescue the princess*.

**Example:**
```text
Input:  dungeon = {{-2, -3, 3}, {-5, -10, 1}, {10, 30, -5}}
Output: 7
Explanation: Optimal path RIGHT -> RIGHT -> DOWN -> DOWN requires 7 initial HP to survive with >= 1 HP at every step.
```

---

## Optimal Approach: Reverse Bottom-Right-to-Top-Left Survival DP ($O(n)$ Space)

### 1. Core Intuition

Forward DP from `(0, 0)` fails optimal substructure because a path with *lower* current HP might later hit a huge health orb, whereas a path with *higher* current HP might die before reaching it—meaning a single state `(r, c)` would have to track both `currentHP` and `minHPSeenSoFar`.

Reversing direction from the princess `(m - 1, n - 1)` back to `(0, 0)` eliminates that dependency! Let `dp[r][c]` be the **minimum HP required upon entering `(r, c)`** to survive to the end:
$$\text{dp}[r][c] = \max\Big(1,\;\; \min(\text{dp}[r + 1][c],\; \text{dp}[r][c + 1]) - \text{dungeon}[r][c]\Big)$$
- To survive leaving `(r, c)` toward the cheaper next room, the knight needs `minExitHp = min(dp[r + 1][c], dp[r][c + 1])` after applying `dungeon[r][c]`.
- Clamping with `max(1, ...)` enforces the survival floor: even if `dungeon[r][c]` is a huge positive orb, the knight still needs at least `1` HP *upon entering* `(r, c)`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

class Solution {
public:
    int calculateMinimumHP(vector<vector<int>>& dungeon) {
        int m = static_cast<int>(dungeon.size());
        int n = static_cast<int>(dungeon[0].size());

        vector<int> dp(n + 1, INT_MAX);
        dp[n - 1] = 1; // Need at least 1 HP after clearing the princess room

        for (int r = m - 1; r >= 0; --r) {
            for (int c = n - 1; c >= 0; --c) {
                int minExitHp = min(dp[c], dp[c + 1]);
                dp[c] = max(1, minExitHp - dungeon[r][c]);
            }
        }

        return dp[0];
    }
};
```

### 3. Detailed Dry Run

**Input:** `dungeon = {{-2, -3, 3}, {-5, -10, 1}, {10, 30, -5}}`

- Init: `dp = {INF, INF, 1, INF}`.
- `r = 2`:
  - `c = 2 (-5)`: `max(1, min(1, INF) - (-5)) = 6`.
  - `c = 1 (30)`: `max(1, min(INF, 6) - 30) = 1`.
  - `c = 0 (10)`: `max(1, min(INF, 1) - 10) = 1` (`dp = {1, 1, 6, INF}`).
- `r = 1`:
  - `c = 2 (1)`: `max(1, min(6, INF) - 1) = 5`.
  - `c = 1 (-10)`: `max(1, min(1, 5) - (-10)) = 11`.
  - `c = 0 (-5)`: `max(1, min(1, 11) - (-5)) = 6` (`dp = {6, 11, 5, INF}`).
- `r = 0`:
  - `c = 2 (3)`: `max(1, min(5, INF) - 3) = 2`.
  - `c = 1 (-3)`: `max(1, min(11, 2) - (-3)) = 5`.
  - `c = 0 (-2)`: `max(1, min(6, 5) - (-2)) = 7` (`dp = {7, 5, 2, INF}`).

**Final Output:** `7`

### 4. Why This Works

From `(r, c)` onward, the future path depends only on having enough HP to clear the bottleneck ahead, so computing minimum entry HP backward makes each cell depend strictly on `(r + 1, c)` and `(r, c + 1)`.

### 5. Important Edge Cases & Follow-Ups

- **All positive orbs (`dungeon = {{100}}`):** `max(1, 1 - 100)` clamps to `1`, because entering any room with `<= 0` HP causes instant death.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(m \cdot n)$ | Single reverse sweep over all $m \cdot n$ rooms. |
| **Space** | $O(n)$ | Padded 1D row array of length `n + 1` seeded with `dp[n - 1] = 1`. |

> **Interview Pattern:** Reverse Goal-to-Start DP (`max(1, min(down, right) - cell)`). Whenever forward states suffer from multi-objective coupling (`currentHP` vs `minHP`), reverse the traversal direction from target to source.
