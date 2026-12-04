---
title: Subarray Sum With One Deletion
order: 1014
difficulty: Medium
leetcode: https://leetcode.com/problems/subarray-sum-with-one-deletion/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, kadane, arrays]
subsection: "Dynamic Programming - Kadane and Subarray Optimization"
---

# LeetCode 1186 — Subarray Sum With One Deletion

**LeetCode:** [Subarray Sum With One Deletion](https://leetcode.com/problems/subarray-sum-with-one-deletion/)

## Problem

Given an array of integers, return the maximum sum for a **non-empty** subarray (contiguous elements) with **at most one element deletion**. In other words, you want to choose a subarray and optionally delete one element from it so that there is still **at least one element left** and the sum of the remaining elements is maximum possible.

**Example:**
```text
Input:  arr = {1, -2, 0, 3}
Output: 4
Explanation: Choose {1, -2, 0, 3} and delete -2 -> {1, 0, 3} has sum 4.
```

---

## Optimal Approach: Two-State (0-Deletion vs 1-Deletion) Kadane DP ($O(1)$ Space)

### 1. Core Intuition

At index `i` (`i >= 1`), maintain two non-empty subarray states ending at index `i`:
1. **`noDelete`:** Maximum subarray sum ending at `i` with **0 deletions** used:
   $$\text{noDelete}_i = \max(\text{arr}[i],\; \text{noDelete}_{i - 1} + \text{arr}[i])$$
2. **`oneDelete`:** Maximum subarray sum ending at `i` with **1 deletion** used—either we delete `arr[i]` itself (inheriting `noDelete_{i - 1}`, which already contains at least one element ending at `i - 1`), or we keep `arr[i]` and extend a subarray that already deleted an earlier element (`oneDelete_{i - 1} + arr[i]`):
   $$\text{oneDelete}_i = \max(\text{noDelete}_{i - 1},\; \text{oneDelete}_{i - 1} + \text{arr}[i])$$

Initialize `noDelete = arr[0]`, `oneDelete = INT_MIN / 2` (since you cannot delete `arr[0]` from a 1-element prefix without leaving an empty subarray), and `ans = arr[0]`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

class Solution {
public:
    int maximumSum(vector<int>& arr) {
        int noDelete = arr[0];
        int oneDelete = INT_MIN / 2;
        int ans = arr[0];

        for (size_t i = 1; i < arr.size(); ++i) {
            int x = arr[i];
            oneDelete = max(noDelete, oneDelete + x);
            noDelete = max(x, noDelete + x);
            ans = max({ans, noDelete, oneDelete});
        }

        return ans;
    }
};
```

### 3. Detailed Dry Run

**Input:** `arr = {1, -2, 0, 3}`

- Init: `noDelete = 1`, `oneDelete = -1073741824`, `ans = 1`.
- `i = 1 (x = -2)`:
  - `oneDelete = max(1, -1073741824 - 2) = 1` (deletes `-2`, keeps `{1}`).
  - `noDelete = max(-2, 1 - 2) = -1`.
  - `ans = max(1, -1, 1) = 1`.
- `i = 2 (x = 0)`:
  - `oneDelete = max(-1, 1 + 0) = 1`.
  - `noDelete = max(0, -1 + 0) = 0`.
  - `ans = max(1, 0, 1) = 1`.
- `i = 3 (x = 3)`:
  - `oneDelete = max(0, 1 + 3) = 4`.
  - `noDelete = max(3, 0 + 3) = 3`.
  - `ans = max(1, 3, 4) = 4`.

**Final Output:** `4`

### 4. Why This Works

Updating `oneDelete` *before* `noDelete` reads `noDelete_{i - 1}`, guaranteeing that deleting `arr[i]` leaves the non-empty prefix ending at `i - 1` intact without violating the at-least-one-element rule.

### 5. Important Edge Cases & Follow-Ups

- **All negative elements (`arr = {-1, -1, -1}`):** `noDelete` stays `-1`, `oneDelete` stays `-1` (leaving one `-1` un-deleted), and `ans` returns `-1` (never `0`).
- **Follow-up — At most `K` deletions:** Generalize to `dp[k] = max(dp[k - 1], dp[k] + x)` iterating `k` from `K` down to `1` in $O(n \cdot K)$ time and $O(K)$ space.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass across `arr`. |
| **Space** | $O(1)$ | Tracks only three scalar integers (`noDelete`, `oneDelete`, `ans`). |

> **Interview Pattern:** Multi-State Budget Kadane (`oneDelete = max(noDelete, oneDelete + x)` updated before `noDelete`).
