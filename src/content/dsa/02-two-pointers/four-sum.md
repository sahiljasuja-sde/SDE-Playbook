---
title: 4Sum
order: 4
subsection: Two Pointers
difficulty: Medium
tags: [dsa, cpp, two-pointers, sorting]
---

# LeetCode 18 — 4Sum

**LeetCode:** [#18 4Sum](https://leetcode.com/problems/four-sum/) · Medium

## Problem

Given an array `nums` of `n` integers, return an array of all the **unique** quadruplets `{nums[a], nums[b], nums[c], nums[d]}` such that `0 <= a, b, c, d < n`, all four indices are distinct, and:
$$nums[a] + nums[b] + nums[c] + nums[d] == target$$

**Example:**
```text
Input:  nums = {1, 0, -1, 0, -2, 2}, target = 0
Output: {{-2, -1, 1, 2}, {-2, 0, 0, 2}, {-1, 0, 0, 1}}
```

---

## Optimal Approach: Sorting + Two Nested Anchors + Two Pointers

### 1. Core Intuition

We generalize `3Sum` by sorting `nums` and fixing two outer anchors `i` and `j` ($i &lt; j$), then running a converging two-pointer scan (`left = j + 1`, `right = n - 1`) to find pairs summing to:
$$target - (nums[i] + nums[j])$$

Two engineering details make this rock-solid in C++:
1. **64-bit arithmetic (`long long`):** Constraints allow `nums[i]` up to $10^9$. Summing four values reaches $4 \times 10^9 &gt; 2^{31} - 1$, which causes signed `int` overflow unless cast to `long long`.
2. **Bound pruning:** Because `nums` is sorted, if the smallest possible 4-sum for anchor `i` already exceeds `target`, no future `i` can succeed (`break`).

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    vector<vector<int>> fourSum(vector<int>& nums, int target) {
        vector<vector<int>> res;
        int n = static_cast<int>(nums.size());
        if (n < 4) return res;

        sort(nums.begin(), nums.end());

        for (int i = 0; i < n - 3; ++i) {
            if (i > 0 && nums[i] == nums[i - 1]) continue;

            // Pruning: minimum possible sum with nums[i] exceeds target
            if ((long long)nums[i] + nums[i + 1] + nums[i + 2] + nums[i + 3] > target) break;
            // Pruning: maximum possible sum with nums[i] is still below target
            if ((long long)nums[i] + nums[n - 3] + nums[n - 2] + nums[n - 1] < target) continue;

            for (int j = i + 1; j < n - 2; ++j) {
                if (j > i + 1 && nums[j] == nums[j - 1]) continue;

                if ((long long)nums[i] + nums[j] + nums[j + 1] + nums[j + 2] > target) break;
                if ((long long)nums[i] + nums[j] + nums[n - 2] + nums[n - 1] < target) continue;

                int left = j + 1;
                int right = n - 1;

                while (left < right) {
                    long long sum = (long long)nums[i] + nums[j] + nums[left] + nums[right];

                    if (sum == target) {
                        res.push_back({nums[i], nums[j], nums[left], nums[right]});
                        while (left < right && nums[left] == nums[left + 1]) ++left;
                        while (left < right && nums[right] == nums[right - 1]) --right;
                        ++left;
                        --right;
                    } else if (sum < target) {
                        ++left;
                    } else {
                        --right;
                    }
                }
            }
        }

        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 0, -1, 0, -2, 2}`, `target = 0`  
**After sorting:** `nums = {-2, -1, 0, 0, 1, 2}`

- **`i = 0 (-2)`:**
  - **`j = 1 (-1)`:** `left = 2 (0)`, `right = 5 (2)`
    - `sum = -2 - 1 + 0 + 2 = -1 < 0` $\rightarrow$ `++left` (`left = 3`, value `0`).
    - `sum = -2 - 1 + 0 + 2 = -1 < 0` $\rightarrow$ `++left` (`left = 4`, value `1`).
    - `sum = -2 - 1 + 1 + 2 = 0 == 0` $\rightarrow$ record `{-2, -1, 1, 2}`.
  - **`j = 2 (0)`:** `left = 3 (0)`, `right = 5 (2)`
    - `sum = -2 + 0 + 0 + 2 = 0 == 0` $\rightarrow$ record `{-2, 0, 0, 2}`.
  - **`j = 3 (0)`:** `nums[3] == nums[2]` $\rightarrow$ skipped.
- **`i = 1 (-1)`:**
  - **`j = 2 (0)`:** `left = 3 (0)`, `right = 5 (2)`
    - `sum = -1 + 0 + 0 + 2 = 1 > 0` $\rightarrow$ `--right` (`right = 4`, value `1`).
    - `sum = -1 + 0 + 0 + 1 = 0 == 0` $\rightarrow$ record `{-1, 0, 0, 1}`.

**Final Output:** `{{-2, -1, 1, 2}, {-2, 0, 0, 2}, {-1, 0, 0, 1}}`

### 4. Why This Works

Fixing two sorted prefixes $(nums[i], nums[j])$ with duplicate guards (`i > 0` and `j > i + 1`) partitions all unique quadruplets by their first two elements, while the inner converging sweep finds every valid suffix pair in $O(n)$.

### 5. Important Edge Cases

- **32-bit signed integer overflow:** `nums = {1000000000, 1000000000, 1000000000, 1000000000}`, `target = 0` $\rightarrow$ casting to `long long` prevents signed overflow UB.
- **Fewer than 4 elements:** `n < 4` returns `{}` immediately before any index access.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n^3)$ | Two nested anchor loops ($O(n^2)$) combined with an $O(n)$ two-pointer sweep. |
| **Space** | $O(1)$ | Auxiliary space is constant outside of the output vector and `std::sort` stack. |

&gt; **Interview Pattern:** $k$-Sum Reduction. Any $k$-Sum problem ($k \ge 3$) reduces to sorting + $k - 2$ nested duplicate-skipping loops + a linear Two-Pointer base case in $O(n^{k-1})$ time.
