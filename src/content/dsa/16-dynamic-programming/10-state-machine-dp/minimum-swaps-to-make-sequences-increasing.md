---
title: Minimum Swaps to Make Sequences Increasing
order: 1090
difficulty: Hard
leetcode: https://leetcode.com/problems/minimum-swaps-to-make-sequences-increasing/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, state-machine, arrays]
subsection: "Dynamic Programming - State Machine DP"
---

# LeetCode 801 — Minimum Swaps to Make Sequences Increasing

**LeetCode:** [Minimum Swaps to Make Sequences Increasing](https://leetcode.com/problems/minimum-swaps-to-make-sequences-increasing/)

## Problem

You are given two integer arrays of the same length `nums1` and `nums2`. In one operation, you are allowed to swap `nums1[i]` with `nums2[i]`. Return *the minimum number of needed operations to make `nums1` and `nums2` **strictly increasing***. The test cases are generated so that the given input always makes it possible.

**Example:**
```text
Input:  nums1 = {1, 3, 5, 4}, nums2 = {1, 2, 3, 7}
Output: 1
Explanation: Swap at index 3 -> nums1 = {1, 3, 5, 7} and nums2 = {1, 2, 3, 4},
             both strictly increasing (1 swap).
```

---

## Optimal Approach: 2-State Parity Machine (`keep`, `swap`) ($O(1)$ Space)

### 1. Core Intuition

At each index `i`, only two choices exist—either **keep** `(nums1[i], nums2[i])` unswapped or **swap** them—and validity depends **only** on the state at `i - 1`! Maintain two rolling integers:
- **`keep`:** Minimum swaps on `0 .. i - 1` ending with index `i - 1` **not swapped**.
- **`swap`:** Minimum swaps on `0 .. i - 1` ending with index `i - 1` **swapped**.

Check the two independent ordering conditions between `i - 1` and `i`:
1. **Same-parity transition (`nums1[i - 1] < nums1[i] && nums2[i - 1] < nums2[i]`):** Both indices can stay unswapped (`keep -> nextKeep`) OR both indices can be swapped (`swap + 1 -> nextSwap`):
   $$\text{nextKeep} = \min(\text{nextKeep},\; \text{keep}), \qquad \text{nextSwap} = \min(\text{nextSwap},\; \text{swap} + 1)$$
2. **Cross-parity transition (`nums1[i - 1] < nums2[i] && nums2[i - 1] < nums1[i]`):** Swapping `i` alone resolves a unswapped `i - 1` (`keep + 1 -> nextSwap`), or keeping `i` resolves a swapped `i - 1` (`swap -> nextKeep`):
   $$\text{nextKeep} = \min(\text{nextKeep},\; \text{swap}), \qquad \text{nextSwap} = \min(\text{nextSwap},\; \text{keep} + 1)$$

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int minSwap(vector<int>& nums1, vector<int>& nums2) {
        int n = static_cast<int>(nums1.size());
        const int INF = n + 1;

        int keep = 0; // Index 0 not swapped
        int swap = 1; // Index 0 swapped

        for (int i = 1; i < n; ++i) {
            int nextKeep = INF;
            int nextSwap = INF;

            // 1. Both indices keep the same orientation (neither swapped, or both swapped)
            if (nums1[i - 1] < nums1[i] && nums2[i - 1] < nums2[i]) {
                nextKeep = min(nextKeep, keep);
                nextSwap = min(nextSwap, swap + 1);
            }

            // 2. Opposite orientations at i - 1 and i (one swapped, one unswapped)
            if (nums1[i - 1] < nums2[i] && nums2[i - 1] < nums1[i]) {
                nextKeep = min(nextKeep, swap);
                nextSwap = min(nextSwap, keep + 1);
            }

            keep = nextKeep;
            swap = nextSwap;
        }

        return min(keep, swap);
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums1 = {1, 3, 5, 4}`, `nums2 = {1, 2, 3, 7}` (`n = 4`)

- Init (`i = 0`): `keep = 0, swap = 1`.
- `i = 1` (`(3, 2)` vs `(1, 1)`):
  - Same-parity (`1 < 3 && 1 < 2`) true $\rightarrow$ `nextKeep = 0, nextSwap = 2`.
  - Cross-parity (`1 < 2 && 1 < 3`) true $\rightarrow$ `nextKeep = min(0, 1) = 0, nextSwap = min(2, 0 + 1) = 1`.
  - `keep = 0, swap = 1`.
- `i = 2` (`(5, 3)` vs `(3, 2)`):
  - Same-parity (`3 < 5 && 2 < 3`) true $\rightarrow$ `nextKeep = 0, nextSwap = 2`.
  - Cross-parity (`3 < 3`) false.
  - `keep = 0, swap = 2`.
- `i = 3` (`(4, 7)` vs `(5, 3)`):
  - Same-parity (`5 < 4`) false.
  - Cross-parity (`5 < 7 && 3 < 4`) true $\rightarrow$ `nextKeep = swap = 2, nextSwap = keep + 1 = 1`.
  - `keep = 2, swap = 1`.
- `min(keep, swap) = min(2, 1) = 1`.

**Final Output:** `1`

### 4. Why This Works

Because `nums1[i]` and `nums2[i]` only exchange values at index `i`, every valid global swap assignment decomposes into binary choices `s_i in {0, 1}` constrained purely by adjacent pairs `(s_{i-1}, s_i)`.

### 5. Important Edge Cases & Follow-Ups

- **Both conditions hold simultaneously (e.g., `(1, 1) -> (3, 2)`):** Using two independent `if` blocks (not `else if`) evaluates both transitions and takes the true minimum.
- **Already strictly increasing (`nums1 = {1, 2, 3}, nums2 = {4, 5, 6}`):** `keep` stays `0`, returning `0`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass evaluating constant transitions at each index. |
| **Space** | $O(1)$ | Four scalar variables (`keep`, `swap`, `nextKeep`, `nextSwap`). |

> **Interview Pattern:** Binary-Choice Adjacent-Constraint State Machine (`keep` vs `swap` at index `i` conditioned only on index `i - 1`).
