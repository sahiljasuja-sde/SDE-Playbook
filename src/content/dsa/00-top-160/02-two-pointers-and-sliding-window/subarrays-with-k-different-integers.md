---
title: Subarrays with K Different Integers
order: 24
subsection: "Two Pointers & Sliding Window"
difficulty: Hard
leetcode: https://leetcode.com/problems/subarrays-with-k-different-integers/
tags: [dsa, cpp, faang-160, sliding-window, hash-map, arrays]
---

# LeetCode 992 — Subarrays with K Different Integers

**LeetCode:** [Subarrays with K Different Integers](https://leetcode.com/problems/subarrays-with-k-different-integers/)

## Problem

Given an integer array `nums` and an integer `k`, return the number of **good subarrays** of `nums`—contiguous subarrays where the number of different integers in that subarray is **exactly `k`**.

**Example:**
```text
Input:  nums = {1, 2, 1, 2, 3}, k = 2
Output: 7
Explanation: Subarrays with exactly 2 distinct integers: {1,2}, {2,1}, {1,2}, {2,3}, {1,2,1}, {2,1,2}, {1,2,1,2}.
```

---

## Optimal Approach: Exact-K Decomposition (`atMost(k) - atMost(k - 1)`)

### 1. Core Intuition

Counting subarrays with **exact** `k` distinct elements directly via a single two-pointer window fails because multiple valid left endpoints can share the same right endpoint `r`. Instead, exploit set subtraction on monotonic constraints:
$$\text{Exact}(k) = \text{AtMost}(k) - \text{AtMost}(k - 1)$$

For `atMost(k)`:
1. Maintain a sliding window `[l, r]` with `distinct <= k`.
2. Advance `r`: if `++freq[nums[r]] == 1`, increment `++distinct`.
3. While `distinct > k`, decrement `--freq[nums[l]]` (decrementing `--distinct` when it hits `0`) and advance `++l`.
4. Every suffix `[l..r], [l+1..r], ..., [r..r]` has at most `k` distinct elements—add `r - l + 1` to `total`!

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
    static int atMost(const vector<int>& nums, int k) {
        if (k <= 0) return 0;

        int n = static_cast<int>(nums.size());
        vector<int> freq(n + 1, 0);
        int l = 0;
        int distinct = 0;
        int total = 0;

        for (int r = 0; r < n; ++r) {
            if (++freq[nums[r]] == 1) {
                ++distinct;
            }

            while (distinct > k) {
                if (--freq[nums[l]] == 0) {
                    --distinct;
                }
                ++l;
            }

            total += (r - l + 1);
        }

        return total;
    }

public:
    int subarraysWithKDistinct(vector<int>& nums, int k) {
        return atMost(nums, k) - atMost(nums, k - 1);
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 2, 1, 2, 3}`, `k = 2`

- `atMost(nums, 2)`:
  - `r = 0`: `[1]` $\rightarrow$ `+1 = 1`
  - `r = 1`: `[1, 2]` $\rightarrow$ `+2 = 3`
  - `r = 2`: `[1, 2, 1]` $\rightarrow$ `+3 = 6`
  - `r = 3`: `[1, 2, 1, 2]` $\rightarrow$ `+4 = 10`
  - `r = 4`: `[1, 2, 1, 2, 3]` shrinks `l` to `3` (`[2, 3]`) $\rightarrow$ `+2 = 12`.
- `atMost(nums, 1)`: single-element runs `{1}, {2}, {1}, {2}, {3}` $\rightarrow$ `5`.
- `Exact(2) = 12 - 5 = 7`.

**Final Output:** `7`

### 4. Why This Works

Because `1 <= nums[i] <= nums.length` is guaranteed by the problem constraints, a flat `vector<int> freq(n + 1, 0)` avoids `unordered_map` hashing overhead, and `if (k <= 0) return 0` handles `k = 1` (`atMost(0) = 0`) cleanly.

### 5. Important Edge Cases & Follow-Ups

- **`k == 1` (`nums = {1, 2, 1}`, `k = 1`):** `atMost(1) = 3`, `atMost(0) = 0` $\rightarrow$ returns `3`.
- **Follow-up — Single-pass 3-pointer alternative:** Maintain two left pointers `l_far` (at most `k`) and `l_near` (at most `k - 1`) simultaneously in a single pass.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Runs two linear `atMost` sliding window passes over `nums`. |
| **Space** | $O(n)$ | Flat frequency table of size `n + 1` (or $O(k)$ with a hash map). |

> **Interview Pattern:** Exact-K via Monotonic Difference (`exact(k) = atMost(k) - atMost(k - 1)`). Whenever an "exact count" constraint breaks sliding-window shrink monotonicity, express it as the difference of two "at most" windows.
