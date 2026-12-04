---
title: Count Number of Nice Subarrays
order: 16
subsection: Sliding Window
difficulty: Medium
tags: [dsa, cpp, sliding-window, exact-k, array]
---

# LeetCode 1248 — Count Number of Nice Subarrays

**LeetCode:** [#1248 Count Number of Nice Subarrays](https://leetcode.com/problems/count-number-of-nice-subarrays/) · Medium

## Problem

Given an array of integers `nums` and an integer `k`, a continuous subarray is called **nice** if there are `k` odd numbers on it. Return the number of **nice** subarrays.

**Example:**
```text
Input:  nums = {1, 1, 2, 1, 1}, k = 3
Output: 2
Explanation: The only subarrays with 3 odd numbers are {1, 1, 2, 1} and {1, 2, 1, 1}.
```

---

## Optimal Approach: Parity Mapping + `AtMost(K) - AtMost(K - 1)`

### 1. Core Intuition

Even numbers contribute `0` to the count of odd numbers, and odd numbers contribute `1` (`nums[i] & 1`). Conceptually replacing each number with `nums[i] % 2` transforms this problem identically into **Binary Subarrays With Sum** with `goal = k`.

Apply:
$$\text{Exact}(k) = \text{AtMost}(k) - \text{AtMost}(k - 1)$$
where `atMost(k)` counts subarrays containing at most `k` odd numbers in $O(1)$ extra space.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
    int atMost(const vector<int>& nums, int k) {
        if (k < 0) return 0;

        int left = 0;
        int oddCount = 0;
        int count = 0;

        for (int right = 0; right < static_cast<int>(nums.size()); ++right) {
            oddCount += (nums[right] & 1);

            while (oddCount > k) {
                oddCount -= (nums[left++] & 1);
            }

            count += (right - left + 1);
        }

        return count;
    }

public:
    int numberOfSubarrays(vector<int>& nums, int k) {
        return atMost(nums, k) - atMost(nums, k - 1);
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 1, 2, 1, 1}`, `k = 3` (parity: `{1, 1, 0, 1, 1}`)

1. **Compute `atMost(nums, 3)`:**
   - `right = 0` (`1`): `oddCount = 1, left = 0` $\rightarrow$ `+1` (`count = 1`).
   - `right = 1` (`1`): `oddCount = 2, left = 0` $\rightarrow$ `+2` (`count = 3`).
   - `right = 2` (`2`): `oddCount = 2, left = 0` $\rightarrow$ `+3` (`count = 6`).
   - `right = 3` (`1`): `oddCount = 3, left = 0` $\rightarrow$ `+4` (`count = 10`).
   - `right = 4` (`1`): `oddCount = 4 > 3` $\rightarrow$ evict `nums[0] = 1` (`oddCount = 3, left = 1`) $\rightarrow$ `+4` (`count = 14`).
2. **Compute `atMost(nums, 2)`:**
   - `right = 0..2`: `count = 1 + 2 + 3 = 6` (`left = 0, oddCount = 2`).
   - `right = 3` (`1`): `oddCount = 3 > 2` $\rightarrow$ evict `nums[0] = 1` (`oddCount = 2, left = 1`) $\rightarrow$ `+3` (`count = 9`).
   - `right = 4` (`1`): `oddCount = 3 > 2` $\rightarrow$ evict `nums[1] = 1` (`oddCount = 2, left = 2`) $\rightarrow$ `+3` (`count = 12`).
3. **Subtract:**
   - `14 - 12 = 2`.

### 4. Why This Works

Bitwise AND `nums[i] & 1` evaluates to `1` for positive odd integers and `0` for even integers without modifying `nums`. Since odd counts are non-negative, `atMost(k)` counts every subarray with $\le k$ odds and `atMost(k - 1)` removes those with $\le k - 1$ odds.

### 5. Important Edge Cases

- **No odd numbers in `nums`:** `nums = {2, 4, 6}, k = 1` $\rightarrow$ `atMost(1) = 6`, `atMost(0) = 6`, returns `6 - 6 = 0`.
- **Single element:** `nums = {7}, k = 1` $\rightarrow$ `atMost(1) = 1`, `atMost(0) = 0`, returns `1`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Two linear passes with $O(1)$ bitwise parity updates. |
| **Space** | $O(1)$ | No auxiliary arrays or prefix-sum hash maps allocated. |

&gt; **Interview Pattern:** Domain Reduction to Binary Subarrays. Whenever a problem counts subarrays with an exact number of elements satisfying a boolean predicate `P(x)` (such as oddness, divisibility, or threshold), treat `P(x)` as `1` and `!P(x)` as `0` and apply `atMost(k) - atMost(k - 1)`.
