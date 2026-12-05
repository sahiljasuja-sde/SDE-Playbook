---
title: Jump Game II – LeetCode 45 (Medium)
order: 3
subsection: DSA
---

# Jump Game II – LeetCode 45 (Medium)

* **LeetCode Link:** [LeetCode 45 – Jump Game II](https://leetcode.com/problems/jump-game-ii/)
* **Section & Pattern:** Pattern 5 – Greedy Algorithms | Implicit BFS Level Frontier
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Meta, Google, Microsoft, Apple, Bloomberg, Uber

---

## 1. Problem Statement
You are given a **0-indexed** array of integers `nums` of length `n`. You are initially positioned at index `0`.

Each element `nums[i]` represents the **maximum length of a forward jump** from index `i`. In other words, if you are at index `i`, you can jump to any index `i + j` where `0 <= j <= nums[i]` and `i + j < n`.

Return the **minimum number of jumps to reach `nums[n - 1]`**. The test cases are generated such that you can **always reach `nums[n - 1]`**.

### Examples
* **Example 1:** `nums = [2, 3, 1, 1, 4]` $\rightarrow$ `0 -> 1` (1 jump), then `1 -> 4` (2nd jump) $\rightarrow$ Output: **`2`**.
* **Example 2:** `nums = [2, 3, 0, 1, 4]` $\rightarrow$ Output: **`2`**.

---

## 2. Key Intuition: Implicit BFS Levels Over Reachable Indices

View reachable indices as **BFS layers** of jump counts:
* `jumps = 0` starts at index `0`, covering range `[0 .. currentEnd]` where `currentEnd = 0`.
* While scanning `i` from `0` to `n - 2` (we do **not** need to jump *from* `n - 1` once reached):
  * Continuously expand `farthest = max(farthest, i + nums[i])` across all indices in the current jump range.
  * When `i == currentEnd`, we have exhausted all positions reachable with `jumps` jumps—so we **commit a jump** (`++jumps;`) and set `currentEnd = farthest;` as the boundary of the next reachable layer!

---

## 3. Detailed Step-by-Step Walkthrough

Consider `nums = [2, 3, 1, 1, 4]` (`n = 5`, loop `i = 0 .. 3`):
* `jumps = 0, currentEnd = 0, farthest = 0`.
* `i = 0` (`2`): `farthest = max(0, 2) = 2`. `i == currentEnd (0)` $\to$ `jumps = 1, currentEnd = 2`.
* `i = 1` (`3`): `farthest = max(2, 1 + 3) = 4`. `1 != 2`.
* `i = 2` (`1`): `farthest = max(4, 2 + 1) = 4`. `i == currentEnd (2)` $\to$ `jumps = 2, currentEnd = 4` (already `>= n - 1`!).
* `i = 3` (`1`): `farthest = max(4, 3 + 1) = 4`. `3 != 4`.
* Loop ends $\to$ return **`2`**.

---

## 4. C++ Solution ($O(N)$ Time, $O(1)$ Space)

```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
public:
    int jump(vector<int>& nums) {
        int n = static_cast<int>(nums.size());
        if (n <= 1) {
            return 0;
        }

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

## 5. Complexity Analysis

**Time Complexity:** $O(N)$ — single linear pass up to n - 2.

**Space Complexity:** $O(1)$ — uses only three integer state variables (jumps, currentEnd, farthest).

## 6. Common Mistakes to Avoid

Looping for (int i = 0; i < n; ++i) without care: Landing on i == n - 1 should not trigger an extra jump if currentEnd happened to equal n - 1; stopping at i < n - 1 cleanly avoids false extra jumps.

## 7. Interview Follow-Ups & Q&A

**Q:** Why is farthest guaranteed to reach n - 1 in valid test cases?

**A:** Because every index in [0 .. currentEnd] can be reached with at most jumps jumps, so max_{0 <= k <= currentEnd} (k + nums[k]) is the maximum index reachable in jumps + 1 jumps.
---
