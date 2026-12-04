---
title: Find All Numbers Disappeared in an Array
order: 45
subsection: In-Place Hashing and Index Placement
difficulty: Easy
leetcode: https://leetcode.com/problems/find-all-numbers-disappeared-in-an-array/
tags: [dsa, cpp, hashing, in-place-hashing, array]
---

# LeetCode 448 — Find All Numbers Disappeared in an Array

**LeetCode:** [Find All Numbers Disappeared in an Array](https://leetcode.com/problems/find-all-numbers-disappeared-in-an-array/)

## Problem

Given an array `nums` of `n` integers where `nums[i]` is in the range `[1, n]`, return an array of all the integers in `[1, n]` that **do not appear** in `nums`. Follow-up: do it without extra space and in $O(n)$ runtime (assuming the returned list does not count as extra space).

**Example:**
```text
Input:  nums = {4, 3, 2, 7, 8, 2, 3, 1}
Output: {5, 6}
Explanation: Indices 4 and 5 (1-based values 5 and 6) remain positive after in-place sign marking.
```

---

## Optimal Approach: In-Place Sign Negation (`idx = abs(nums[i]) - 1`)

### 1. Core Intuition

Because every value lies in `[1, n]`, each number `v` maps bijectively to a valid 0-based array index `v - 1`. Use the **sign bit** of `nums[v - 1]` as a boolean `visited` flag:
1. For each element `x` in `nums`, compute `idx = abs(x) - 1` (using `abs` because `nums[i]` may already have been negated by an earlier element!).
2. If `nums[idx] > 0`, flip its sign: `nums[idx] = -nums[idx]`.
3. In a second pass over `i = 0 .. n - 1`, any index `i` where `nums[i] > 0` was never visited—meaning `i + 1` is missing from `nums`.

### 2. Optimal C++ Solution

```cpp
#include <cstdlib>
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> findDisappearedNumbers(vector<int>& nums) {
        int n = static_cast<int>(nums.size());

        for (int i = 0; i < n; ++i) {
            int idx = abs(nums[i]) - 1;
            if (nums[idx] > 0) {
                nums[idx] = -nums[idx];
            }
        }

        vector<int> missing;
        for (int i = 0; i < n; ++i) {
            if (nums[i] > 0) {
                missing.push_back(i + 1);
            }
        }

        return missing;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {4, 3, 2, 7, 8, 2, 3, 1}` (`n = 8`)

- **Pass 1 (Negate visited indices):**
  - `4` $\rightarrow$ `idx = 3` (`7 -> -7`)
  - `3` $\rightarrow$ `idx = 2` (`2 -> -2`)
  - `|-2| = 2` $\rightarrow$ `idx = 1` (`3 -> -3`)
  - `|-7| = 7` $\rightarrow$ `idx = 6` (`3 -> -3`)
  - `8` $\rightarrow$ `idx = 7` (`1 -> -1`)
  - `2` $\rightarrow$ `idx = 1` (already `-3`)
  - `|-3| = 3` $\rightarrow$ `idx = 2` (already `-2`)
  - `|-1| = 1` $\rightarrow$ `idx = 0` (`4 -> -4`)
  - Resulting `nums`: `{-4, -3, -2, -7, 8, 2, -3, -1}`.
- **Pass 2:** `nums[4] = 8 > 0` (`4 + 1 = 5`) and `nums[5] = 2 > 0` (`5 + 1 = 6`).

**Final Output:** `{5, 6}`

### 4. Why This Works

Negating `nums[idx]` preserves the original magnitude `abs(nums[idx])` while storing 1 bit of presence metadata inside the sign bit without allocating a separate `vector<bool>`.

### 5. Important Edge Cases

- **All identical elements (`{1, 1, 1}`):** `idx = 0` is negated once; indices `1` and `2` stay positive and return `{2, 3}`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Two linear passes over `nums`. |
| **Space** | $O(1)$ | Auxiliary space excluding output `missing`. |

> **Interview Pattern:** In-Place Sign-Bit Hashing (`nums[abs(x) - 1] < 0`). Whenever array elements lie in `[1, n]`, use the sign bit of `nums[val - 1]` as an $O(1)$-space visited set.
