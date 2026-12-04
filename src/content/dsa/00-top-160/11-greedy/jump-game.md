---
title: Jump Game
order: 124
subsection: "Greedy"
difficulty: Medium
leetcode: https://leetcode.com/problems/jump-game/
tags: [dsa, cpp, faang-160, greedy, arrays]
---

# LeetCode 55 — Jump Game

**LeetCode:** [Jump Game](https://leetcode.com/problems/jump-game/)

## Problem

You are given an integer array `nums`. You are initially positioned at the array's **first index**, and each element in the array represents your **maximum jump length** at that position. Return `true` if you can reach the last index, or `false` otherwise.

**Example:**
```text
Input:  nums = {2, 3, 1, 1, 4}
Output: true
Explanation: Jump 1 step from index 0 to 1, then 3 steps to the last index.
```

---

## Optimal Approach: Farthest-Reachable Horizon Greedy ($O(1)$ Space)

### 1. Core Intuition

Because every index `0 .. maxReach` is reachable, the set of reachable indices always forms a contiguous prefix `[0, maxReach]`:
1. Maintain `int maxReach = 0` representing the farthest index reachable so far.
2. Scan `i` from `0` to `n - 1`:
   - If `i > maxReach`, index `i` (and everything beyond it) is unreachable across a zero-pit $\rightarrow$ return `false`.
   - Expand the horizon: `maxReach = max(maxReach, i + nums[i])`.
   - If `maxReach >= n - 1`, return `true` immediately!

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    bool canJump(vector<int>& nums) {
        int n = static_cast<int>(nums.size());
        int maxReach = 0;

        for (int i = 0; i < n; ++i) {
            if (i > maxReach) {
                return false;
            }
            maxReach = max(maxReach, i + nums[i]);
            if (maxReach >= n - 1) {
                return true;
            }
        }

        return true;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {3, 2, 1, 0, 4}` (`n = 5`)

- `i = 0`: `0 <= 0`, `maxReach = max(0, 0 + 3) = 3`.
- `i = 1`: `1 <= 3`, `maxReach = max(3, 1 + 2) = 3`.
- `i = 2`: `2 <= 3`, `maxReach = max(3, 2 + 1) = 3`.
- `i = 3`: `3 <= 3`, `maxReach = max(3, 3 + 0) = 3`.
- `i = 4`: `4 > 3` $\rightarrow$ returns `false`!

**Final Output:** `false`

### 4. Why This Works

Since jumps allow moving *any* distance from `1` up to `nums[i]`, there are never isolated reachable islands—only a single prefix `[0, maxReach]` whose right boundary monotonically advances until it either covers `n - 1` or stalls before `i`.

### 5. Important Edge Cases & Follow-Ups

- **Single element (`nums = {0}`):** `n - 1 = 0`, `maxReach = 0 >= 0` returns `true` immediately.
- **Leading zero on multi-element array (`nums = {0, 2, 3}`):** At `i = 0`, `maxReach = 0`; at `i = 1 > 0`, returns `false`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear scan with early exit once `maxReach >= n - 1`. |
| **Space** | $O(1)$ | Tracks only a single integer `maxReach`. |

> **Interview Pattern:** Monotonic Reachability Frontier (`if (i > maxReach) return false; maxReach = max(maxReach, i + nums[i]);`). Avoids $O(n^2)$ DP completely.
