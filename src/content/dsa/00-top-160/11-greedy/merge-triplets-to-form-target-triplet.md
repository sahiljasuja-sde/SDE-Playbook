---
title: Merge Triplets to Form Target Triplet
order: 128
subsection: "Greedy"
difficulty: Medium
leetcode: https://leetcode.com/problems/merge-triplets-to-form-target-triplet/
tags: [dsa, cpp, faang-160, greedy, arrays]
---

# LeetCode 1899 — Merge Triplets to Form Target Triplet

**LeetCode:** [Merge Triplets to Form Target Triplet](https://leetcode.com/problems/merge-triplets-to-form-target-triplet/)

## Problem

A **triplet** is an array of three integers. You are given a 2D integer array `triplets` and an integer array `target = [x, y, z]`. To obtain `target`, you may apply the operation of selecting two triplets `triplets[i]` and `triplets[j]` (`i != j`) and updating `triplets[j] = [max(a_i, a_j), max(b_i, b_j), max(c_i, c_j)]` any number of times. Return `true` if it is possible to obtain the `target` triplet as an element of `triplets`, or `false` otherwise.

**Example:**
```text
Input:  triplets = {{2, 5, 3}, {1, 8, 4}, {1, 7, 5}}, target = {2, 7, 5}
Output: true
Explanation: Discard {1, 8, 4} (8 > 7); merging {2, 5, 3} and {1, 7, 5} gives {max(2,1), max(5,7), max(3,5)} = {2, 7, 5}.
```

---

## Optimal Approach: Monotonic-Ceiling Safe-Triplet Filter ($O(1)$ Space)

### 1. Core Intuition

The component-wise `max` operation is **monotonically non-decreasing**—once a coordinate exceeds `target[k]`, no subsequent `max` operation can ever shrink it back down:
1. Any triplet `t` where `t[0] > target[0] || t[1] > target[1] || t[2] > target[2]` is **toxic** and can never participate in any merge sequence that produces `target`.
2. Conversely, merging *all* remaining **safe** triplets (`t[k] <= target[k]` for all `k in {0, 1, 2}`) can never overshoot `target` in any coordinate, and reaches `target` if and only if at least one safe triplet achieves equality `t[k] == target[k]` in each coordinate `0`, `1`, and `2`.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    bool mergeTriplets(vector<vector<int>>& triplets, vector<int>& target) {
        bool has0 = false;
        bool has1 = false;
        bool has2 = false;

        for (const auto& t : triplets) {
            if (t[0] > target[0] || t[1] > target[1] || t[2] > target[2]) {
                continue;
            }
            if (t[0] == target[0]) has0 = true;
            if (t[1] == target[1]) has1 = true;
            if (t[2] == target[2]) has2 = true;

            if (has0 && has1 && has2) {
                return true;
            }
        }

        return false;
    }
};
```

### 3. Detailed Dry Run

**Input:** `triplets = {{2, 5, 3}, {1, 8, 4}, {1, 7, 5}}`, `target = {2, 7, 5}`

- `t = {2, 5, 3}`: safe (`2 <= 2, 5 <= 7, 3 <= 5`) $\rightarrow$ `has0 = true`.
- `t = {1, 8, 4}`: `8 > 7` $\rightarrow$ skipped.
- `t = {1, 7, 5}`: safe (`1 <= 2, 7 <= 7, 5 <= 5`) $\rightarrow$ `has1 = true, has2 = true`.
- `has0 && has1 && has2` is `true` $\rightarrow$ returns `true` immediately!

**Final Output:** `true`

### 4. Why This Works

Filtering out every triplet that exceeds `target` in any dimension turns merging into an associative, commutative union of coordinate upper bounds bounded above by `target`.

### 5. Important Edge Cases & Follow-Ups

- **Triplet already equals `target` (`triplets = {{2, 7, 5}}`):** Zero merge operations are needed (`has0 = has1 = has2 = true` on that single triplet), returning `true`.
- **Target coordinate matched only by a toxic triplet (`triplets = {{2, 8, 5}, {1, 7, 4}}, target = {2, 7, 5}`):** `{2, 8, 5}` is filtered out due to `8 > 7`, leaving `has0 = false` and `has2 = false`, returning `false`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass over `triplets` with early exit once all 3 flags become `true`. |
| **Space** | $O(1)$ | Tracks only three boolean flags (`has0`, `has1`, `has2`). |

> **Interview Pattern:** Monotonic-Operation Ceiling Filter (discard any candidate exceeding the target bound on any axis, then check coordinate coverage).
