---
title: 4Sum
order: 4
subsection: Hash Maps and Sets
difficulty: Medium
leetcode: https://leetcode.com/problems/4sum/
tags: [dsa, cpp, hashing, two-pointers, sorting]
---

# LeetCode 18 — 4Sum

**LeetCode:** [4Sum](https://leetcode.com/problems/4sum/)

## Problem

Given an array `nums` of `n` integers and an integer `target`, return an array of all unique quadruplets `{nums[a], nums[b], nums[c], nums[d]}` such that `a, b, c, d` are pairwise distinct and `nums[a] + nums[b] + nums[c] + nums[d] == target`.

**Example:**
```text
Input:  nums = {1, 0, -1, 0, -2, 2}, target = 0
Output: {{-2, -1, 1, 2}, {-2, 0, 0, 2}, {-1, 0, 0, 1}}
```

---

## Optimal Approach: Sort + Nested Anchors (`i, j`) + Two Pointers with Bounds Pruning

### 1. Core Intuition

Extend **3Sum** by anchoring two outer indices `i` and `j` (`0 <= i < j < n - 2`) on the sorted array and running two pointers `left = j + 1`, `right = n - 1` for the remaining pair:
1. **Deduplicate `i` and `j`:** Skip if `i > 0 && nums[i] == nums[i - 1]` or `j > i + 1 && nums[j] == nums[j - 1]`.
2. **Min/Max Range Pruning:**
   - If the smallest possible 4-sum starting at `i` exceeds `target` (`1LL * nums[i] + nums[i+1] + nums[i+2] + nums[i+3] > target`), `break`.
   - If the largest possible 4-sum using `nums[i]` is still `< target` (`1LL * nums[i] + nums[n-3] + nums[n-2] + nums[n-1] < target`), `continue`.
3. **64-bit Arithmetic:** Since `nums[i]` can be up to $\pm 10^9$, summing four elements can reach $\pm 4 \times 10^9 > \text{INT\_MAX}$—use `long long`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    vector<vector<int>> fourSum(vector<int>& nums, int target) {
        sort(nums.begin(), nums.end());
        int n = static_cast<int>(nums.size());
        vector<vector<int>> res;
        if (n < 4) return res;

        for (int i = 0; i < n - 3; ++i) {
            if (i > 0 && nums[i] == nums[i - 1]) continue;

            // Pruning on outer anchor i
            if (1LL * nums[i] + nums[i + 1] + nums[i + 2] + nums[i + 3] > target) break;
            if (1LL * nums[i] + nums[n - 3] + nums[n - 2] + nums[n - 1] < target) continue;

            for (int j = i + 1; j < n - 2; ++j) {
                if (j > i + 1 && nums[j] == nums[j - 1]) continue;

                // Pruning on inner anchor j
                if (1LL * nums[i] + nums[j] + nums[j + 1] + nums[j + 2] > target) break;
                if (1LL * nums[i] + nums[j] + nums[n - 2] + nums[n - 1] < target) continue;

                long long rem = static_cast<long long>(target) - nums[i] - nums[j];
                int left = j + 1;
                int right = n - 1;

                while (left < right) {
                    long long twoSum = static_cast<long long>(nums[left]) + nums[right];

                    if (twoSum == rem) {
                        res.push_back({nums[i], nums[j], nums[left], nums[right]});
                        ++left;
                        --right;

                        while (left < right && nums[left] == nums[left - 1]) ++left;
                        while (left < right && nums[right] == nums[right + 1]) --right;
                    } else if (twoSum < rem) {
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

**Input:** `nums = {1, 0, -1, 0, -2, 2}`, `target = 0` $\rightarrow$ **Sorted:** `{-2, -1, 0, 0, 1, 2}`

- **`i = 0` (`-2`):**
  - `j = 1` (`-1`, `rem = 3`): `left = 2 (0), right = 5 (2)` $\rightarrow$ `0 + 2 = 2 < 3` $\rightarrow$ `left = 4 (1), right = 5 (2)` $\rightarrow$ `1 + 2 = 3 == 3` $\rightarrow$ push `{-2, -1, 1, 2}`.
  - `j = 2` (`0`, `rem = 2`): `left = 3 (0), right = 5 (2)` $\rightarrow$ `0 + 2 = 2 == 2` $\rightarrow$ push `{-2, 0, 0, 2}`.
  - `j = 3` (`0`): skipped (`nums[3] == nums[2]`).
- **`i = 1` (`-1`):**
  - `j = 2` (`0`, `rem = 1`): `left = 3 (0), right = 4 (1)` $\rightarrow$ `0 + 1 = 1 == 1` $\rightarrow$ push `{-1, 0, 0, 1}`.

**Final Output:** `{{-2, -1, 1, 2}, {-2, 0, 0, 2}, {-1, 0, 0, 1}}`

### 4. Why This Works

Reducing $k$-Sum by $k - 2$ nested loops down to a sorted 2-pointer base case yields $O(n^{k-1})$ time and $O(1)$ auxiliary space while pruning unreachable branches early.

### 5. Important Edge Cases

- **32-bit overflow:** `nums = {1000000000, 1000000000, 1000000000, 1000000000}, target = -294967296` $\rightarrow$ `1LL` prevents signed overflow wrap-around.
- **Fewer than 4 elements (`n < 4`):** Guarded immediately at the top.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n^3)$ | Two nested anchor loops ($O(n^2)$) each executing an $O(n)$ two-pointer sweep. |
| **Space** | $O(1)$ | Auxiliary space excluding output vector. |

> **Interview Pattern:** $k$-Sum with Bounds Pruning & `long long` Guards. Always cast sums to `long long` when constraints allow `|nums[i]| <= 10^9`, and check `j > i + 1` (not `j > 0`) when deduplicating the second anchor.
