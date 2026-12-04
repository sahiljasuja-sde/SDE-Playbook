---
title: Median of Two Sorted Arrays
order: 33
subsection: "Binary Search"
difficulty: Hard
leetcode: https://leetcode.com/problems/median-of-two-sorted-arrays/
tags: [dsa, cpp, faang-160, binary-search, divide-and-conquer, arrays]
---

# LeetCode 4 — Median of Two Sorted Arrays

**LeetCode:** [Median of Two Sorted Arrays](https://leetcode.com/problems/median-of-two-sorted-arrays/)

## Problem

Given two sorted arrays `nums1` and `nums2` of size $m$ and $n$ respectively, return the **median** of the two sorted arrays in **$O(\log(m + n))$** (specifically $O(\log(\min(m, n)))$) overall runtime complexity.

**Example:**
```text
Input:  nums1 = {1, 2}, nums2 = {3, 4}
Output: 2.5
Explanation: Merged sorted sequence is {1, 2, 3, 4}; median is (2 + 3) / 2.0 = 2.5.
```

---

## Optimal Approach: Binary Search Partition Cut on the Smaller Array

### 1. Core Intuition

Partition `nums1` at cut `cut1` (`0 <= cut1 <= m`) and `nums2` at cut `cut2 = (m + n + 1) / 2 - cut1` so that the combined left half holds `half = (m + n + 1) / 2` elements:
- Define the four boundary values around the cuts (using `INT_MIN` / `INT_MAX` sentinels at array edges):
  - `l1 = (cut1 == 0) ? INT_MIN : nums1[cut1 - 1]`
  - `r1 = (cut1 == m) ? INT_MAX : nums1[cut1]`
  - `l2 = (cut2 == 0) ? INT_MIN : nums2[cut2 - 1]`
  - `r2 = (cut2 == n) ? INT_MAX : nums2[cut2]`
- The partition is valid **if and only if every left element is `<=` every right element**:
  $$l_1 \le r_2 \quad \text{and} \quad l_2 \le r_1$$
- If `l1 > r2`, `cut1` took too many elements from `nums1` $\rightarrow$ `r = cut1 - 1`; if `l2 > r1`, `cut1` took too few $\rightarrow$ `l = cut1 + 1`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

class Solution {
public:
    double findMedianSortedArrays(vector<int>& nums1, vector<int>& nums2) {
        if (nums1.size() > nums2.size()) {
            return findMedianSortedArrays(nums2, nums1);
        }

        int m = static_cast<int>(nums1.size());
        int n = static_cast<int>(nums2.size());
        int half = (m + n + 1) / 2;

        int l = 0;
        int r = m;

        while (l <= r) {
            int cut1 = l + (r - l) / 2;
            int cut2 = half - cut1;

            int l1 = (cut1 == 0) ? INT_MIN : nums1[cut1 - 1];
            int r1 = (cut1 == m) ? INT_MAX : nums1[cut1];
            int l2 = (cut2 == 0) ? INT_MIN : nums2[cut2 - 1];
            int r2 = (cut2 == n) ? INT_MAX : nums2[cut2];

            if (l1 <= r2 && l2 <= r1) {
                if ((m + n) % 2 == 1) {
                    return static_cast<double>(max(l1, l2));
                }
                return (max(l1, l2) + min(r1, r2)) / 2.0;
            }

            if (l1 > r2) {
                r = cut1 - 1;
            } else {
                l = cut1 + 1;
            }
        }

        return 0.0;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums1 = {1, 3}`, `nums2 = {2}` (`m = 2, n = 1` $\rightarrow$ swapped so `nums1 = {2}`, `nums2 = {1, 3}`, `m = 1, n = 2, half = 2`)

- `l = 0, r = 1`: `cut1 = 0`, `cut2 = 2`:
  - `l1 = INT_MIN, r1 = 2`, `l2 = 3, r2 = INT_MAX`.
  - `l2 (3) > r1 (2)` $\rightarrow$ `l = 1`.
- `l = 1, r = 1`: `cut1 = 1`, `cut2 = 1`:
  - `l1 = 2, r1 = INT_MAX`, `l2 = 1, r2 = 3`.
  - `l1 (2) <= r2 (3)` and `l2 (1) <= r1 (INT_MAX)` $\rightarrow$ valid! Total length `3` is odd $\rightarrow$ returns `max(2, 1) = 2.0`.

**Final Output:** `2.0`

### 4. Why This Works

Swapping so `m <= n` guarantees `0 <= cut2 <= n` for every `cut1` in `[0, m]`, preventing out-of-bounds indexing on `nums2` while achieving logarithmic runtime in the shorter array.

### 5. Important Edge Cases & Follow-Ups

- **One array is empty (`nums1 = {}, nums2 = {2, 3}`):** `m = 0` runs one iteration with `cut1 = 0, cut2 = 1` and returns `(2 + 3) / 2.0 = 2.5`.
- **Follow-up — Find $k$-th smallest element of two sorted arrays:** Replace `half = (m + n + 1) / 2` with `k` and narrow `cut1` bounds to `[max(0, k - n), min(m, k)]`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(\log(\min(m, n)))$ | Binary searches the partition point exclusively on the smaller array. |
| **Space** | $O(1)$ | Uses only constant scalar cut indices and sentinels. |

> **Interview Pattern:** Dual-Array Cut Partition (`l1 <= r2 && l2 <= r1`). Always binary search the **shorter** array so the complementary cut `half - cut1` is guaranteed to stay within `[0, n]`.
