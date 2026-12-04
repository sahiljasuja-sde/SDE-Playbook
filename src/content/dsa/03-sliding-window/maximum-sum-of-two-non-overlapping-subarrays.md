---
title: Maximum Sum of Two Non-Overlapping Subarrays
order: 23
subsection: Sliding Window
difficulty: Medium
tags: [dsa, cpp, sliding-window, prefix-sum, array]
---

# LeetCode 1031 — Maximum Sum of Two Non-Overlapping Subarrays

**LeetCode:** [#1031 Maximum Sum of Two Non-Overlapping Subarrays](https://leetcode.com/problems/maximum-sum-of-two-non-overlapping-subarrays/) · Medium

## Problem

Given an integer array `nums` and two integers `firstLen` and `secondLen`, return the maximum sum of elements in two **non-overlapping** contiguous subarrays with lengths `firstLen` and `secondLen`.

The array with length `firstLen` could occur before or after the array with length `secondLen`, but they have to be non-overlapping.

**Example:**
```text
Input:  nums = {0, 6, 5, 2, 2, 5, 1, 9, 4}, firstLen = 1, secondLen = 2
Output: 20
Explanation: One choice of subarrays is {9} with length 1, and {6, 5} with length 2 (sum = 9 + 11 = 20).
```

---

## Optimal Approach: Dual Adjacent Fixed Sliding Windows

### 1. Core Intuition

There are only two possible relative orderings of the two non-overlapping subarrays:
1. Subarray of length `L = firstLen` appears **strictly before** subarray of length `M = secondLen`.
2. Subarray of length `L = secondLen` appears **strictly before** subarray of length `M = firstLen`.

Write a single helper `maxOrdered(nums, L, M)` where `L` precedes `M`:
- Slide two adjacent fixed windows ending at index `i` (for `i >= L + M`):
  - `sumM`: sum of the trailing `M`-window `[i - M + 1 .. i]`.
  - `sumL`: sum of the preceding `L`-window `[i - M - L + 1 .. i - M]`.
- Maintain `maxL = max(maxL, sumL)`—the best `L`-length subarray anywhere to the left of `sumM`—and update `best = max(best, maxL + sumM)`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

class Solution {
    // Computes max sum when L-length subarray precedes M-length subarray
    int maxOrdered(const vector<int>& nums, int L, int M) {
        int n = static_cast<int>(nums.size());

        int sumL = accumulate(nums.begin(), nums.begin() + L, 0);
        int sumM = accumulate(nums.begin() + L, nums.begin() + L + M, 0);

        int maxL = sumL;
        int best = maxL + sumM;

        for (int i = L + M; i < n; ++i) {
            sumL += nums[i - M] - nums[i - M - L];
            sumM += nums[i] - nums[i - M];

            maxL = max(maxL, sumL);
            best = max(best, maxL + sumM);
        }

        return best;
    }

public:
    int maxSumTwoNoOverlap(vector<int>& nums, int firstLen, int secondLen) {
        return max(maxOrdered(nums, firstLen, secondLen),
                   maxOrdered(nums, secondLen, firstLen));
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {0, 6, 5, 2, 2, 5, 1, 9, 4}`, `firstLen = 1, secondLen = 2`

1. **Pass 1: `maxOrdered(nums, L = 1, M = 2)` (`1`-window before `2`-window):**
   - Init (`i = 0..2`): `sumL = {0} = 0`, `sumM = {6, 5} = 11`, `maxL = 0, best = 11`.
   - `i = 3`: `sumL = {6} = 6`, `sumM = {5, 2} = 7`, `maxL = 6, best = 13`.
   - `i = 4..6`: `maxL` stays `6` (`{6}`), `best` stays `13`.
   - `i = 7`: `sumL = {5} = 5`, `sumM = {1, 9} = 10`, `maxL` stays `6`, and `best = 6 + 10 = 16`.
   - `i = 8`: `sumL = {1} = 1`, `sumM = {9, 4} = 13`, `maxL` stays `6`, and `best = 6 + 13 = 19`.
2. **Pass 2: `maxOrdered(nums, L = 2, M = 1)` (`2`-window before `1`-window):**
   - Init (`i = 0..2`): `sumL = {0, 6} = 6`, `sumM = {5} = 5`, `maxL = 6, best = 11`.
   - `i = 3`: `sumL = {6, 5} = 11` (`maxL = 11`), `sumM = {2} = 2`, `best = 13`.
   - `i = 4..6`: `maxL = 11`, `best` reaches `11 + 5 = 16`.
   - `i = 7`: `sumL = {5, 1} = 6` (`maxL = 11`), `sumM = {9} = 9` $\rightarrow$ `best = 11 + 9 = 20` (`{6, 5}` + `{9}`).
   - `i = 8`: `sumL = {1, 9} = 10`, `sumM = {4} = 4`, `best` stays `20`.
3. **Final Output:** `max(19, 20) = 20`.

### 4. Why This Works

At every step `i`, `sumL` covers `[i - M - L + 1 .. i - M]` and `sumM` covers `[i - M + 1 .. i]`—strictly disjoint by construction. Tracking the running prefix maximum `maxL` evaluates every valid non-overlapping pair `(L-window, M-window)` in $O(n)$ time and $O(1)$ space without allocating prefix/suffix DP arrays.

### 5. Important Edge Cases

- **Exact array fit (`firstLen + secondLen == nums.size()`):** The `for (int i = L + M; i < n; ++i)` loop does not run, and the initial `maxL + sumM` returns the exact split sum.
- **Equal lengths (`firstLen == secondLen`):** Both calls to `maxOrdered` compute the identical optimal pair cleanly.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Two single-pass sliding-window sweeps (`(L, M)` and `(M, L)`). |
| **Space** | $O(1)$ | Replaces $O(n)$ prefix/suffix DP arrays with running window sums. |

&gt; **Interview Pattern:** Two-Pass Ordered Sliding Windows. Whenever you need two non-overlapping subarrays of fixed sizes `L` and `M`, run a symmetric helper for `(L before M)` and `(M before L)` while maintaining `maxL` ahead of the trailing `M`-window.
