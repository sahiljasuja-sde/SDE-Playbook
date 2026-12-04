---
title: Jump Game II
order: 125
subsection: "Greedy"
difficulty: Medium
leetcode: https://leetcode.com/problems/jump-game-ii/
tags: [dsa, cpp, faang-160, greedy, bfs, arrays]
---

# LeetCode 45 — Jump Game II

**LeetCode:** [Jump Game II](https://leetcode.com/problems/jump-game-ii/)

## Problem

You are given a 0-indexed array of integers `nums` of length `n`, where `nums[i]` represents the maximum forward jump length from index `i`. Return the **minimum number of jumps** to reach `nums[n - 1]`. The test cases are generated such that you can always reach `nums[n - 1]`.

**Example:**
```text
Input:  nums = {2, 3, 1, 1, 4}
Output: 2
Explanation: Jump 1 step from index 0 to 1, then 3 steps to the last index (2 jumps total).
```

---

## Optimal Approach: Implicit BFS Level-Window Greedy ($O(1)$ Space)

### 1. Core Intuition

Think of each jump as expanding a **BFS frontier window** `[windowStart, currentEnd]` of indices reachable in exactly `jumps` moves:
1. Maintain `jumps = 0`, `currentEnd = 0` (end of the current jump's reachable range), and `farthest = 0` (furthest index reachable in `jumps + 1` moves).
2. Scan `i` from `0` up to `n - 2` (we stop at `n - 2` because once `currentEnd` reaches `n - 1`, no extra jump is needed):
   - Update `farthest = max(farthest, i + nums[i])`.
   - When `i == currentEnd`, we have exhausted all launch pads for the current jump—commit the next jump (`++jumps`), advance `currentEnd = farthest`, and break early if `currentEnd >= n - 1`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int jump(vector<int>& nums) {
        int n = static_cast<int>(nums.size());
        int jumps = 0;
        int currentEnd = 0;
        int farthest = 0;

        for (int i = 0; i < n - 1; ++i) {
            farthest = max(farthest, i + nums[i]);

            if (i == currentEnd) {
                ++jumps;
                currentEnd = farthest;
                if (currentEnd >= n - 1) {
                    break;
                }
            }
        }

        return jumps;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {2, 3, 1, 1, 4}` (`n = 5`)

- Init: `jumps = 0, currentEnd = 0, farthest = 0`.
- `i = 0`: `farthest = max(0, 0 + 2) = 2`. `i == currentEnd (0)` $\rightarrow$ `jumps = 1, currentEnd = 2`.
- `i = 1`: `farthest = max(2, 1 + 3) = 4`.
- `i = 2`: `farthest = max(4, 2 + 1) = 4`. `i == currentEnd (2)` $\rightarrow$ `jumps = 2, currentEnd = 4 >= 4` $\rightarrow$ `break`.
- Returns `2`.

**Final Output:** `2`

### 4. Why This Works

Scanning all indices inside `[prevEnd + 1, currentEnd]` guarantees that `farthest` captures the single best launch point for jump `jumps + 1`, simulating unweighted shortest-path BFS in $O(n)$ time and $O(1)$ space.

### 5. Important Edge Cases & Follow-Ups

- **Single-element array (`nums = {0}`):** Loop condition `i < 0` executes zero times, returning `0` jumps.
- **Follow-up — Jump Game III (LC 1306, bidirectional `i +/- arr[i]`):** Jumps are no longer contiguous intervals, so switch to explicit visited-array BFS/DFS in $O(n)$ time and $O(n)$ space.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Visits each index in `0 .. n - 2` at most once. |
| **Space** | $O(1)$ | Tracks only three scalar counters (`jumps`, `currentEnd`, `farthest`). |

> **Interview Pattern:** Implicit 1D BFS Window (`if (i == currentEnd) { ++jumps; currentEnd = farthest; }`). Loop strictly to `n - 2` so landing directly on `n - 1` never triggers a phantom extra jump.
