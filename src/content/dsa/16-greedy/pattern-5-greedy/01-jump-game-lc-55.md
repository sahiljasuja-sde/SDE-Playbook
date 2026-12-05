---
title: Jump Game – LeetCode 55 (Medium)
order: 2
subsection: DSA
---

# Jump Game – LeetCode 55 (Medium)

* **LeetCode Link:** [LeetCode 55 – Jump Game](https://leetcode.com/problems/jump-game/)
* **Section & Pattern:** Pattern 5 – Greedy Algorithms | Reachability Frontier
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Meta, Microsoft, Google, Apple, Bloomberg, Uber

---

## 1. Problem Statement
You are given an integer array `nums`. You are initially positioned at the array's **first index (`0`)**, and each element in the array represents your **maximum jump length** at that position.

Return `true` **if you can reach the last index (`nums.size() - 1`)**, or `false` **otherwise**.

### Examples
* **Example 1:** `nums = [2, 3, 1, 1, 4]` $\rightarrow$ Jump `1` step from index `0` to `1`, then `3` steps to the last index `4` $\rightarrow$ Output: **`true`**.
* **Example 2:** `nums = [3, 2, 1, 0, 4]` $\rightarrow$ You always arrive at index `3` (value `0`), so `maxReach` never exceeds `3` $\rightarrow$ Output: **`false`**.

---

## 2. Key Intuition: Track the Farthest Reachable Index (`maxReach`)

As you scan `i` from `0` to `n - 1`:
1. If `i > maxReach`, index `i` is **unreachable** from any earlier index $\to$ return `false`.
2. Otherwise, update `maxReach = max(maxReach, i + nums[i])`.
3. If `maxReach >= n - 1`, we can already reach (or pass) the final index $\to$ return `true`.

---

## 3. Detailed Step-by-Step Walkthrough

Consider `nums = [3, 2, 1, 0, 4]` (`n = 5`):
* `i = 0` (`3`): `0 <= 0` $\to$ `maxReach = max(0, 0 + 3) = 3`.
* `i = 1` (`2`): `1 <= 3` $\to$ `maxReach = max(3, 1 + 2) = 3`.
* `i = 2` (`1`): `2 <= 3` $\to$ `maxReach = max(3, 2 + 1) = 3`.
* `i = 3` (`0`): `3 <= 3` $\to$ `maxReach = max(3, 3 + 0) = 3`.
* `i = 4` (`4`): **`4 > maxReach (3)`** $\to$ return **`false`**.

---

## 4. C++ Solution ($O(N)$ Time, $O(1)$ Space)

```cpp
#include <vector>
#include <algorithm>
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

## 5. Complexity Analysis

**Time Complexity:** $O(N)$ — single scan across at most N elements.

**Space Complexity:** $O(1)$ — uses only maxReach and loop index i.

## 6. Common Mistakes to Avoid

Checking if (i > maxReach) after updating maxReach = max(maxReach, i + nums[i]): If i was already unreachable, updating maxReach from an unreachable index i is invalid. Check if (i > maxReach) return false; first.

## 7. Interview Follow-Ups & Q&A

**Q:** How do you find the minimum number of jumps to reach n - 1?

**A:** See LeetCode 45 (Jump Game II), which tracks currentEnd and farthest across implicit BFS levels.
---
