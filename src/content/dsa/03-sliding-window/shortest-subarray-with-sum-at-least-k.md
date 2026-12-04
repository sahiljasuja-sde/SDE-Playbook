---
title: Shortest Subarray with Sum at Least K
order: 21
subsection: Sliding Window
difficulty: Hard
tags: [dsa, cpp, sliding-window, monotonic-deque, prefix-sum]
---

# LeetCode 862 — Shortest Subarray with Sum at Least K

**LeetCode:** [#862 Shortest Subarray with Sum at Least K](https://leetcode.com/problems/shortest-subarray-with-sum-at-least-k/) · Hard

## Problem

Given an integer array `nums` (which **may contain negative numbers**) and an integer `k`, return the length of the shortest non-empty contiguous subarray of `nums` with a sum of at least `k`. If there is no such subarray, return `-1`.

**Example:**
```text
Input:  nums = {2, -1, 2}, k = 3
Output: 3
Explanation: The entire array {2, -1, 2} has sum 3 >= 3 and length 3.
```

---

## Optimal Approach: Prefix Sums + Monotonic Increasing Deque

### 1. Core Intuition

Why doesn't standard two-pointer shrinking (from **Minimum Size Subarray Sum**) work here? Because `nums` can contain **negative numbers**! Removing a negative number from the left *increases* the remaining sum, so stopping early when `sum < k` can miss a shorter valid subarray further right.

Instead, build prefix sums `P[0..n]` where $P[0] = 0$ and $P[i] = \sum_{t=0}^{i-1} nums[t]$. Then:
$$\text{sum}(nums[j .. i - 1]) = P[i] - P[j] \quad (0 \le j &lt; i \le n)$$

Maintain a **monotonic increasing `deque<int>`** of candidate start indices `j`:
1. **Pop valid candidates from the front (`while P[i] - P[dq.front()] >= k`):**
   - Update `ans = min(ans, i - dq.front())` and `pop_front()`.
   - Why can we permanently discard `dq.front()`? Because for any future index $i' &gt; i$, $i' - dq.front() &gt; i - dq.front()$, so `dq.front()` can never produce a shorter subarray than it just did with `i`!
2. **Maintain increasing prefix sums from the back (`while P[i] <= P[dq.back()]`):**
   - `pop_back()`.
   - Why? Because `i > dq.back()` (giving shorter lengths $i' - i &lt; i' - dq.back()$) AND $P[i] \le P[dq.back()]$ (giving larger or equal subarray sums $P[i'] - P[i] \ge P[i'] - P[dq.back()]$). Thus `i` strictly dominates `dq.back()`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <climits>
#include <deque>
#include <vector>
using namespace std;

class Solution {
public:
    int shortestSubarray(vector<int>& nums, int k) {
        int n = static_cast<int>(nums.size());
        vector<long long> P(n + 1, 0);
        for (int i = 0; i < n; ++i) {
            P[i + 1] = P[i] + nums[i];
        }

        deque<int> dq;  // Stores prefix indices j with strictly increasing P[j]
        int ans = INT_MAX;

        for (int i = 0; i <= n; ++i) {
            // 1. Front candidates with P[i] - P[j] >= k achieve their shortest possible length at i
            while (!dq.empty() && P[i] - P[dq.front()] >= k) {
                ans = min(ans, i - dq.front());
                dq.pop_front();
            }

            // 2. Back candidates with P[j] >= P[i] are strictly dominated by i
            while (!dq.empty() && P[i] <= P[dq.back()]) {
                dq.pop_back();
            }

            dq.push_back(i);
        }

        return ans == INT_MAX ? -1 : ans;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {2, -1, 2}`, `k = 3`  
**Prefix Sums `P`:** `P = {0, 2, 1, 3}`

- **`i = 0` (`P[0] = 0`):** `dq = [0]`.
- **`i = 1` (`P[1] = 2`):** `2 - 0 = 2 < 3`; `2 > 0` $\rightarrow$ `dq = [0, 1]`.
- **`i = 2` (`P[2] = 1`):** `1 - 0 = 1 < 3`; `P[2] (1) <= P[1] (2)` $\rightarrow$ pop `1` (dominated), push `2` $\rightarrow$ `dq = [0, 2]`.
- **`i = 3` (`P[3] = 3`):**
  - `P[3] - P[0] = 3 - 0 = 3 >= 3` $\rightarrow$ `ans = min(INT_MAX, 3 - 0) = 3`, pop `0`.
  - Next front is `2`: `P[3] - P[2] = 3 - 1 = 2 < 3` $\rightarrow$ stop.
  - Push `3` $\rightarrow$ `dq = [2, 3]`.

**Final Output:** `3`

### 4. Why This Works

The two deque rules eliminate every suboptimal start index `j` in $O(1)$ amortized time:
- Rule 1 greedily pairs each `j` with its **first** qualifying endpoint `i` and removes `j`.
- Rule 2 removes any `j` preceded by a smaller or equal prefix sum later in the array.

### 5. Important Edge Cases

- **All negative elements:** `nums = {-1, -2, -3}, k = 1` $\rightarrow$ `ans` stays `INT_MAX`, returns `-1`.
- **Prefix sum 32-bit overflow:** `n = 10^5` and `nums[i] = -10^5` gives $P[n] = -10^{10}$, requiring `vector<long long> P`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Each of the `n + 1` prefix indices is pushed and popped at most once. |
| **Space** | $O(n)$ | Prefix sum array `P` and deque `dq` each take $O(n)$ memory. |

&gt; **Interview Pattern:** Prefix Sums + Monotonic Deque (Sliding Window with Negative Numbers). When negative elements destroy standard sliding-window monotonicity, convert subarray sums to `P[i] - P[j]` and use a monotonic increasing deque of prefix indices.
