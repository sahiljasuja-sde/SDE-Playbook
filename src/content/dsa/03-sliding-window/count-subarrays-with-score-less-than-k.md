---
title: Count Subarrays With Score Less Than K
order: 19
subsection: Sliding Window
difficulty: Hard
tags: [dsa, cpp, sliding-window, array]
---

# LeetCode 2302 — Count Subarrays With Score Less Than K

**LeetCode:** [#2302 Count Subarrays With Score Less Than K](https://leetcode.com/problems/count-subarrays-with-score-less-than-k/) · Hard

## Problem

The **score** of an array is defined as the product of its sum and its length:
$$\text{score}(nums[l..r]) = \left(\sum_{i=l}^{r} nums[i]\right) \times (r - l + 1)$$

Given a positive integer array `nums` and an integer `k`, return the number of non-empty subarrays of `nums` whose score is **strictly less** than `k`.

**Example:**
```text
Input:  nums = {2, 1, 4, 3, 5}, k = 10
Output: 6
Explanation: The 6 subarrays having scores less than 10 are:
{2} (score 2), {1} (score 1), {4} (score 4), {3} (score 3), {5} (score 5), and {2, 1} (score 3 * 2 = 6).
```

---

## Optimal Approach: Variable Sliding Window with Monotonic Score

### 1. Core Intuition

Because every element is strictly positive (`nums[i] >= 1`):
- Expanding `right` increases both `sum` and `length = right - left + 1`, so `score` strictly increases.
- Advancing `left` decreases both `sum` and `length`, so `score` strictly decreases.

For each `right`, add `nums[right]` to `sum` and advance `left` while `sum * (right - left + 1) >= k`. Once `sum * (right - left + 1) < k`, every suffix `[l..right]` ($left \le l \le right$) has smaller or equal sum and smaller or equal length—so all `right - left + 1` subarrays ending at `right` have score $&lt; k$.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    long long countSubarrays(vector<int>& nums, long long k) {
        int left = 0;
        long long sum = 0;
        long long ans = 0;

        for (int right = 0; right < static_cast<int>(nums.size()); ++right) {
            sum += nums[right];

            while (left <= right && sum * (right - left + 1) >= k) {
                sum -= nums[left++];
            }

            ans += (right - left + 1);
        }

        return ans;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {2, 1, 4, 3, 5}`, `k = 10`  
**Initially:** `left = 0, sum = 0, ans = 0`

- **`right = 0` (`2`):** `sum = 2, len = 1`, `score = 2 * 1 = 2 < 10` $\rightarrow$ `ans += 1` (`1`).
- **`right = 1` (`1`):** `sum = 3, len = 2`, `score = 3 * 2 = 6 < 10` $\rightarrow$ `ans += 2` (`3`).
- **`right = 2` (`4`):** `sum = 7, len = 3`, `score = 21 >= 10`:
  - Evict `nums[0] = 2` $\rightarrow$ `sum = 5, len = 2`, `score = 10 >= 10`.
  - Evict `nums[1] = 1` $\rightarrow$ `sum = 4, len = 1`, `score = 4 < 10` (`left = 2`).
  - `ans += 2 - 2 + 1 = 1` (`4`).
- **`right = 3` (`3`):** `sum = 7, len = 2`, `score = 14 >= 10`:
  - Evict `nums[2] = 4` $\rightarrow$ `sum = 3, len = 1`, `score = 3 < 10` (`left = 3`).
  - `ans += 3 - 3 + 1 = 1` (`5`).
- **`right = 4` (`5`):** `sum = 8, len = 2`, `score = 16 >= 10`:
  - Evict `nums[3] = 3` $\rightarrow$ `sum = 5, len = 1`, `score = 5 < 10` (`left = 4`).
  - `ans += 4 - 4 + 1 = 1` (`6`).

**Final Output:** `6`

### 4. Why This Works

The score function $f(l, r) = (\sum_{i=l}^r nums[i]) \cdot (r - l + 1)$ is monotone under inclusion on positive arrays: if $[l', r] \subseteq [l, r]$, then $f(l', r) \le f(l, r)$. Thus finding the minimal valid `left` for each `right` captures all `right - left + 1` valid subarrays ending at `right`.

### 5. Important Edge Cases

- **`k == 1`:** Even a 1-element subarray has score `nums[right] * 1 >= 1 >= k`, so `left` advances to `right + 1`, and `right - left + 1` evaluates to `0`.
- **Large score product:** `sum` can reach $10^{10}$ and `length` up to $10^5$, so `sum * (right - left + 1)` reaches $10^{15}$—using `long long` prevents overflow.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | `left` and `right` each advance at most $n$ times across the array. |
| **Space** | $O(1)$ | Only three scalar variables (`left`, `sum`, `ans`). |

&gt; **Interview Pattern:** Monotone-Subarray Counting (`right - left + 1`). Any property $P([l, r])$ that is inherited by all sub-intervals $[l', r] \subseteq [l, r]$ can be counted in $O(n)$ by finding the smallest valid `left` for each `right` and adding `right - left + 1`.
