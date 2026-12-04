---
title: 3Sum
order: 3
subsection: Hash Maps and Sets
difficulty: Medium
leetcode: https://leetcode.com/problems/3sum/
tags: [dsa, cpp, hashing, two-pointers, sorting]
---

# LeetCode 15 — 3Sum

**LeetCode:** [3Sum](https://leetcode.com/problems/3sum/)

## Problem

Given an integer array `nums`, return all unique triplets `{nums[i], nums[j], nums[k]}` such that `i != j`, `i != k`, `j != k`, and `nums[i] + nums[j] + nums[k] == 0`. The solution set must **not contain duplicate triplets**.

**Example:**
```text
Input:  nums = {-1, 0, 1, 2, -1, -4}
Output: {{-1, -1, 2}, {-1, 0, 1}}
Explanation: Sorting produces {-4, -1, -1, 0, 1, 2}, yielding two distinct zero-sum triplets.
```

---

## Optimal Approach: Sort + Anchor Element + Deduplicated Two-Pointer / Hash Lookup

### 1. Core Intuition

Sorting `nums` first ($O(n \log n)$) makes duplicate skipping trivial without needing a `set<vector<int>>`:
1. Anchor `nums[i]` for `i = 0 .. n - 3`.
   - **Early pruning:** If `nums[i] > 0`, no three positive numbers can sum to `0`—`break`.
   - **Anchor deduplication:** If `i > 0 && nums[i] == nums[i - 1]`, `continue` to skip duplicate first elements.
2. Solve the remaining sorted 2-sum problem `nums[left] + nums[right] == -nums[i]` on `[i + 1, n - 1]`:
   - When a match is found, record `{nums[i], nums[left], nums[right]}`, advance `++left` and `--right`, and skip past any identical adjacent values (`while (left < right && nums[left] == nums[left - 1]) ++left;`).

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    vector<vector<int>> threeSum(vector<int>& nums) {
        sort(nums.begin(), nums.end());
        int n = static_cast<int>(nums.size());
        vector<vector<int>> res;

        for (int i = 0; i < n - 2; ++i) {
            if (nums[i] > 0) break;  // Remaining elements are all positive
            if (i > 0 && nums[i] == nums[i - 1]) continue;

            int left = i + 1;
            int right = n - 1;
            int target = -nums[i];

            while (left < right) {
                int sum = nums[left] + nums[right];

                if (sum == target) {
                    res.push_back({nums[i], nums[left], nums[right]});
                    ++left;
                    --right;

                    while (left < right && nums[left] == nums[left - 1]) ++left;
                    while (left < right && nums[right] == nums[right + 1]) --right;
                } else if (sum < target) {
                    ++left;
                } else {
                    --right;
                }
            }
        }

        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {-1, 0, 1, 2, -1, -4}` $\rightarrow$ **Sorted:** `{-4, -1, -1, 0, 1, 2}`

- **`i = 0` (`nums[0] = -4`, `target = 4`):** `left = 1, right = 5` $\rightarrow$ max sum `-1 + 2 = 1 < 4`, no match.
- **`i = 1` (`nums[1] = -1`, `target = 1`):**
  - `left = 2 (-1), right = 5 (2)` $\rightarrow$ `-1 + 2 = 1 == 1` $\rightarrow$ push `{-1, -1, 2}`, `left = 3, right = 4`.
  - `left = 3 (0), right = 4 (1)` $\rightarrow$ `0 + 1 = 1 == 1` $\rightarrow$ push `{-1, 0, 1}`, `left = 4, right = 3` (exit `while`).
- **`i = 2` (`nums[2] = -1`):** `nums[2] == nums[1]` $\rightarrow$ skipped!
- **`i = 3` (`nums[3] = 0`, `target = 0`):** `left = 4 (1), right = 5 (2)` $\rightarrow$ `1 + 2 = 3 > 0`, no match.

**Final Output:** `{{-1, -1, 2}, {-1, 0, 1}}`

### 4. Why This Works

Fixing `nums[i]` reduces 3Sum to 2Sum in $O(n)$ per anchor. Skipping equal adjacent values at all three positions (`i`, `left`, `right`) guarantees every emitted triplet is unique without extra hash set memory.

### 5. Important Edge Cases

- **All zeroes:** `nums = {0, 0, 0, 0}` $\rightarrow$ `i = 0` emits `{0, 0, 0}` once, deduplication skips the rest.
- **No valid triplet:** `nums = {1, 2, 3}` $\rightarrow$ `nums[0] > 0` breaks immediately and returns `{}`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n^2)$ | $O(n \log n)$ sort plus $n$ linear two-pointer sweeps. |
| **Space** | $O(1)$ | Auxiliary space excluding output vector and `std::sort` stack. |

> **Interview Pattern:** $k$-Sum Reduction (`Sort + Anchor + Deduplicate`). Always sort first so duplicate skipping becomes a simple `arr[idx] == arr[idx - 1]` check rather than hashing tuple keys.
