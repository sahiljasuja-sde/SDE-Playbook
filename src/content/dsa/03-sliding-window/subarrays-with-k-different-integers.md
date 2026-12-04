---
title: Subarrays with K Different Integers
order: 14
subsection: Sliding Window
difficulty: Hard
tags: [dsa, cpp, sliding-window, exact-k, hashing]
---

# LeetCode 992 — Subarrays with K Different Integers

**LeetCode:** [#992 Subarrays with K Different Integers](https://leetcode.com/problems/subarrays-with-k-different-integers/) · Hard

## Problem

Given an integer array `nums` and an integer `k`, return the number of **good subarrays** of `nums`. A good array is a contiguous subarray where the number of different integers in that subarray is **exactly** `k`.

**Example:**
```text
Input:  nums = {1, 2, 1, 2, 3}, k = 2
Output: 7
Explanation: Subarrays formed with exactly 2 different integers:
{1,2}, {2,1}, {1,2}, {2,3}, {1,2,1}, {2,1,2}, {1,2,1,2}.
```

---

## Optimal Approach: Exact-K Reduction (`AtMost(K) - AtMost(K - 1)`)

### 1. Core Intuition

A standard variable sliding window fails when trying to count subarrays with **exact** $K$ distinct elements because multiple valid start indices can share the same right endpoint `right` (for example, in `{1, 2, 1, 2}` with $k = 2$, indices `0`, `1`, and `2` are all valid starts ending at index `3`). Shrinking `left` past index `0` would skip those intermediate valid subarrays.

Instead, use the universal set-subtraction identity:
$$\text{Exact}(k) = \text{AtMost}(k) - \text{AtMost}(k - 1)$$

Counting subarrays with **at most** $k$ distinct integers is strictly monotonic: once `[left, right]` has $\le k$ distinct integers, every suffix `[l..right]` ($left \le l \le right$) also has $\le k$ distinct integers, contributing `right - left + 1` subarrays at each step.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
    int atMost(const vector<int>& nums, int k) {
        if (k <= 0) return 0;

        int n = static_cast<int>(nums.size());
        // Problem guarantees 1 <= nums[i] <= nums.length, so a flat vector beats unordered_map
        vector<int> freq(n + 1, 0);
        int left = 0;
        int distinct = 0;
        int count = 0;

        for (int right = 0; right < n; ++right) {
            if (freq[nums[right]] == 0) {
                ++distinct;
            }
            ++freq[nums[right]];

            while (distinct > k) {
                --freq[nums[left]];
                if (freq[nums[left]] == 0) {
                    --distinct;
                }
                ++left;
            }

            count += (right - left + 1);
        }

        return count;
    }

public:
    int subarraysWithKDistinct(vector<int>& nums, int k) {
        return atMost(nums, k) - atMost(nums, k - 1);
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 2, 1, 2, 3}`, `k = 2`

1. **Compute `atMost(nums, 2)`:**
   - `right = 0` (`1`): `distinct = 1 <= 2`, `left = 0` $\rightarrow$ `+1` (`count = 1`).
   - `right = 1` (`2`): `distinct = 2 <= 2`, `left = 0` $\rightarrow$ `+2` (`count = 3`).
   - `right = 2` (`1`): `distinct = 2 <= 2`, `left = 0` $\rightarrow$ `+3` (`count = 6`).
   - `right = 3` (`2`): `distinct = 2 <= 2`, `left = 0` $\rightarrow$ `+4` (`count = 10`).
   - `right = 4` (`3`): `distinct = 3 > 2` $\rightarrow$ shrink `left` past `1(0), 2(1), 1(2)` until `left = 3` (`{2, 3}`, `distinct = 2`) $\rightarrow$ `+2` (`count = 12`).
2. **Compute `atMost(nums, 1)`:**
   - Every adjacent element differs, so each window shrinks to length `1`: `1 + 1 + 1 + 1 + 1 = 5`.
3. **Subtract:**
   - `atMost(2) - atMost(1) = 12 - 5 = 7`.

### 4. Why This Works

Let $S_{\le k}$ be the set of contiguous subarrays with at most $k$ distinct values. Since $S_{\le k - 1} \subseteq S_{\le k}$ and $S_{\le k} \setminus S_{\le k - 1} = S_{= k}$, subtracting their cardinalities yields the exact count of subarrays with $k$ distinct values.

### 5. Important Edge Cases

- **`k == 1`:** `atMost(nums, k - 1)` receives `k = 0`; the `if (k <= 0) return 0;` guard immediately returns `0` without entering the loop.
- **`k >` total distinct elements in `nums`:** Both `atMost(k)` and `atMost(k - 1)` return $\frac{n(n+1)}{2}$, cleanly yielding `0`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Two linear sliding-window passes (`atMost(k)` and `atMost(k - 1)`). |
| **Space** | $O(n)$ | Direct-addressed `vector<int> freq(n + 1)` avoids hash table overhead. |

&gt; **Interview Pattern:** Exact-$K$ via `AtMost(K) - AtMost(K - 1)`. Whenever asked to **count** subarrays with *exact* $K$ distinct items, odd numbers, or sum over non-negative elements, write a single monotonic `atMost(k)` helper and subtract `atMost(k - 1)`.
