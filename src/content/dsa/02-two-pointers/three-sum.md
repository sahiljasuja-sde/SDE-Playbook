---
title: 3Sum
order: 2
subsection: Two Pointers
difficulty: Medium
tags: [dsa, cpp, two-pointers, sorting]
---

# LeetCode 15 — 3Sum

**LeetCode:** [#15 3Sum](https://leetcode.com/problems/three-sum/) · Medium

## Problem

Given an integer array `nums`, return all the triplets `{nums[i], nums[j], nums[k]}` such that `i != j`, `i != k`, and `j != k`, and:
$$nums[i] + nums[j] + nums[k] == 0$$

The solution set must **not** contain duplicate triplets.

**Example:**
```text
Input:  nums = {-1, 0, 1, 2, -1, -4}
Output: {{-1, -1, 2}, {-1, 0, 1}}
Explanation: The distinct triplets that sum to 0 are {-1, 0, 1} and {-1, -1, 2}.
```

---

## Optimal Approach: Sorting + Fixed Anchor + Converging Two Pointers

### 1. Core Intuition

A brute-force triple loop takes $O(n^3)$ time and requires a `set<vector<int>>` to deduplicate triplets. By sorting `nums` first in $O(n \log n)$ time:
1. We fix the first element `nums[i]` as an anchor.
2. The remaining problem becomes finding two elements in `[i + 1, n - 1]` whose sum equals `-nums[i]`—which is **Two Sum II** in $O(n)$ time.
3. Because equal numbers are now adjacent in the sorted array, we can skip duplicate values at `i`, `left`, and `right` in $O(1)$ space without any extra hash set.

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
        sort(nums.begin(), nums.end());

        for (int i = 0; i < n - 2; ++i) {
            // Early exit: if the smallest number is > 0, no triplet can sum to 0
            if (nums[i] > 0) break;

            // Skip duplicate anchor values
            if (i > 0 && nums[i] == nums[i - 1]) continue;

            int left = i + 1;
            int right = n - 1;

            while (left < right) {
                int sum = nums[i] + nums[left] + nums[right];

                if (sum == 0) {
                    res.push_back({nums[i], nums[left], nums[right]});

                    // Skip duplicate second and third elements
                    while (left < right && nums[left] == nums[left + 1]) ++left;
                    while (left < right && nums[right] == nums[right - 1]) --right;

                    ++left;
                    --right;
                } else if (sum < 0) {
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

**Input:** `nums = {-1, 0, 1, 2, -1, -4}`  
**After sorting:** `nums = {-4, -1, -1, 0, 1, 2}`

- **Outer `i = 0` (`nums[0] = -4`):** `left = 1 (-1)`, `right = 5 (2)`
  - Max possible sum with `-4` is `-4 + 1 + 2 = -1 < 0`, so `left` advances until `left == right`. No triplets found.
- **Outer `i = 1` (`nums[1] = -1`):** `left = 2 (-1)`, `right = 5 (2)`
  - **Step 1:** `sum = -1 + (-1) + 2 = 0` $\rightarrow$ push `{-1, -1, 2}`. Advance `left = 3`, `right = 4`.
  - **Step 2:** `sum = -1 + 0 + 1 = 0` $\rightarrow$ push `{-1, 0, 1}`. Advance `left = 4`, `right = 3` (`left < right` ends).
- **Outer `i = 2` (`nums[2] = -1`):**
  - `nums[2] == nums[1]` (`-1 == -1`) $\rightarrow$ skipped via `continue` so `{-1, 0, 1}` is not generated twice.
- **Outer `i = 3` (`nums[3] = 0`):** `left = 4 (1)`, `right = 5 (2)`
  - `sum = 0 + 1 + 2 = 3 > 0` $\rightarrow$ `--right` (`right = 4`), loop terminates.

**Final Output:** `{{-1, -1, 2}, {-1, 0, 1}}`

### 4. Why This Works

1. **Completeness:** Every valid triplet $(a, b, c)$ with $a \le b \le c$ has a first occurrence of $a$ at some index $i$. The inner two-pointer sweep explores all sums in `[i + 1, n - 1]` for that anchor.
2. **Uniqueness:** Skipping `nums[i] == nums[i - 1]` prevents repeating the same first value $a$, and advancing `left` and `right` past identical adjacent values prevents repeating $(b, c)$ for a fixed $a$.

### 5. Important Edge Cases

- **All zeroes:** `nums = {0, 0, 0, 0}` $\rightarrow$ `i = 0` records `{0, 0, 0}`, inner duplicate loops advance `left` to `2` and `right` to `1`, and `i = 1` skips via `nums[1] == nums[0]`. Output: `{{0, 0, 0}}`.
- **All positive numbers:** `nums = {1, 2, 3, 4}` $\rightarrow$ `nums[0] > 0` triggers `break` immediately in $O(1)$ after sorting.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n^2)$ | Sorting takes $O(n \log n)$, followed by $n$ outer anchors each running an $O(n)$ two-pointer scan. |
| **Space** | $O(1)$ | Excluding the output vector and $O(\log n)$ `std::sort` stack space, no auxiliary containers are used. |

&gt; **Interview Pattern:** Sort + Fix Anchor + Two Pointers. Sorting unlocks $O(1)$-space duplicate elimination and reduces an $O(n^k)$ search to $O(n^{k-1})$.
