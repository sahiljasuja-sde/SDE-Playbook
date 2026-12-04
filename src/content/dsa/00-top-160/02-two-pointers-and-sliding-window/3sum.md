---
title: 3Sum
order: 15
subsection: "Two Pointers & Sliding Window"
difficulty: Medium
leetcode: https://leetcode.com/problems/3sum/
tags: [dsa, cpp, faang-160, two-pointers, sorting, arrays]
---

# LeetCode 15 — 3Sum

**LeetCode:** [3Sum](https://leetcode.com/problems/3sum/)

## Problem

Given an integer array `nums`, return all unique triplets `[nums[i], nums[j], nums[k]]` such that `i != j`, `i != k`, `j != k`, and `nums[i] + nums[j] + nums[k] == 0`. The solution set must **not** contain duplicate triplets.

**Example:**
```text
Input:  nums = {-1, 0, 1, 2, -1, -4}
Output: {{-1, -1, 2}, {-1, 0, 1}}
Explanation: Sorting enables O(n) Two Sum II sweeps per anchor element and O(1) duplicate skipping.
```

---

## Optimal Approach: Sort + Anchor Loop + Two-Pointer Sweep with Duplicate Skipping

### 1. Core Intuition

Reduce 3Sum to $n$ instances of sorted 2Sum:
1. Sort `nums` in ascending order ($O(n \log n)$).
2. Iterate anchor index `i` from `0` to `n - 3`:
   - **Early exit:** If `nums[i] > 0`, no three elements from `i` onward can sum to `0`—`break`.
   - **Skip anchor duplicates:** If `i > 0 && nums[i] == nums[i - 1]`, `continue`.
   - Run converging pointers `l = i + 1` and `r = n - 1` looking for `nums[l] + nums[r] == -nums[i]`.
   - When a triplet matches, record `{nums[i], nums[l], nums[r]}`, advance `++l` and `--r`, and skip any consecutive identical values at `l` and `r`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    vector<vector<int>> threeSum(vector<int>& nums) {
        vector<vector<int>> res;
        int n = static_cast<int>(nums.size());
        if (n < 3) return res;

        sort(nums.begin(), nums.end());

        for (int i = 0; i < n - 2; ++i) {
            if (nums[i] > 0) break;
            if (i > 0 && nums[i] == nums[i - 1]) continue;

            int l = i + 1;
            int r = n - 1;

            while (l < r) {
                int sum = nums[i] + nums[l] + nums[r];
                if (sum < 0) {
                    ++l;
                } else if (sum > 0) {
                    --r;
                } else {
                    res.push_back({nums[i], nums[l], nums[r]});
                    ++l;
                    --r;
                    while (l < r && nums[l] == nums[l - 1]) ++l;
                    while (l < r && nums[r] == nums[r + 1]) --r;
                }
            }
        }

        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {-1, 0, 1, 2, -1, -4}` $\rightarrow$ sorted: `{-4, -1, -1, 0, 1, 2}`

- `i = 0` (`nums[0] = -4`): `l = 1, r = 5` $\rightarrow$ max sum `-4 + 1 + 2 = -1 < 0` $\rightarrow$ no match.
- `i = 1` (`nums[1] = -1`):
  - `l = 2 (-1), r = 5 (2)`: sum `0` $\rightarrow$ push `{-1, -1, 2}`, advance to `l = 3 (0), r = 4 (1)`.
  - `l = 3 (0), r = 4 (1)`: sum `0` $\rightarrow$ push `{-1, 0, 1}`, advance `l = 4, r = 3` (loop ends).
- `i = 2` (`nums[2] = -1 == nums[1]`): skipped!
- `i = 3` (`nums[3] = 0`): `l = 4 (1), r = 5 (2)` $\rightarrow$ sum `3 > 0` $\rightarrow$ no match.

**Final Output:** `{{-1, -1, 2}, {-1, 0, 1}}`

### 4. Why This Works

Sorting groups identical numbers contiguously, letting adjacent-element comparisons (`nums[i] == nums[i - 1]`, `nums[l] == nums[l - 1]`) enforce uniqueness without a hash set of triplets.

### 5. Important Edge Cases & Follow-Ups

- **All zeroes (`{0, 0, 0, 0}`):** `i = 0` records `{0, 0, 0}`, `while (l < r && nums[l] == nums[l - 1])` collapses `l` past remaining zeroes, and `i = 1` is skipped—returning `{{0, 0, 0}}`.
- **Follow-up — 4Sum (LC 18) / k-Sum:** Nest another sorted anchor loop (`O(n^3)`) or generalize recursively down to the $O(n)$ 2-pointer base case.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n^2)$ | $O(n \log n)$ sort followed by $n$ linear two-pointer sweeps. |
| **Space** | $O(1)$ auxiliary | Excluding output storage and $O(\log n)$ `std::sort` stack frames. |

> **Interview Pattern:** Sort + Anchor Fix + Two-Pointer Sweep (`while (l < r && nums[l] == nums[l - 1]) ++l`). Deduplicate only *after* recording a valid match.
