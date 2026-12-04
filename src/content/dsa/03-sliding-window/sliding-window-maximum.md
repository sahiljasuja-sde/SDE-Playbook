---
title: Sliding Window Maximum
order: 5
subsection: Sliding Window
difficulty: Hard
tags: [dsa, cpp, sliding-window, monotonic-deque]
---

# LeetCode 239 — Sliding Window Maximum

**LeetCode:** [#239 Sliding Window Maximum](https://leetcode.com/problems/sliding-window-maximum/) · Hard

## Problem

You are given an array of integers `nums`, and there is a sliding window of size `k` moving from the very left of the array to the very right. You can only see the `k` numbers in the window. Each time the sliding window moves right by one position, return the max sliding window.

**Example:**
```text
Input:  nums = {1, 3, -1, -3, 5, 3, 6, 7}, k = 3
Output: {3, 3, 5, 5, 6, 7}
Explanation:
Window position                Max
---------------               -----
[1  3  -1] -3  5  3  6  7       3
 1 [3  -1  -3] 5  3  6  7       3
 1  3 [-1  -3  5] 3  6  7       5
 1  3  -1 [-3  5  3] 6  7       5
 1  3  -1  -3 [5  3  6] 7       6
 1  3  -1  -3  5 [3  6  7]      7
```

---

## Optimal Approach: Fixed Sliding Window + Monotonic Decreasing Deque

### 1. Core Intuition

Unlike sum, `max` is **not invertible**—when the current maximum leaves the window, subtracting it does not reveal the second-largest element. Using a `priority_queue` takes $O(n \log k)$ time.

To get $O(1)$ amortized maximum queries, maintain a **monotonic decreasing `deque<int>` storing indices**:
1. **Evict expired indices from front:** If `dq.front() <= i - k`, that index has fallen outside `[i - k + 1, i]`, so `pop_front()`.
2. **Maintain decreasing order from back:** While `nums[dq.back()] <= nums[i]`, `pop_back()`. Why? Any earlier element `dq.back()` that is smaller than or equal to `nums[i]` will **expire earlier** and is **smaller** than `nums[i]`, so it can never be the maximum of the current or any future window.
3. **Push `i` and query front:** Push `i` to the back; once `i >= k - 1`, `nums[dq.front()]` is the exact maximum of `[i - k + 1, i]`.

### 2. Optimal C++ Solution

```cpp
#include <deque>
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> maxSlidingWindow(vector<int>& nums, int k) {
        int n = static_cast<int>(nums.size());
        deque<int> dq;  // Stores indices; nums[dq] is strictly decreasing
        vector<int> res;
        res.reserve(n - k + 1);

        for (int i = 0; i < n; ++i) {
            // 1. Remove indices that have slid out of the window [i - k + 1, i]
            while (!dq.empty() && dq.front() <= i - k) {
                dq.pop_front();
            }

            // 2. Remove smaller/equal elements from back (dominated by nums[i])
            while (!dq.empty() && nums[dq.back()] <= nums[i]) {
                dq.pop_back();
            }

            // 3. Push current index
            dq.push_back(i);

            // 4. Record maximum once the first k elements have been processed
            if (i >= k - 1) {
                res.push_back(nums[dq.front()]);
            }
        }

        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 3, -1, -3, 5, 3, 6, 7}`, `k = 3`

- **`i = 0` (`1`):** `dq = [0]` (`{1}`).
- **`i = 1` (`3`):** `nums[0] (1) <= 3` $\rightarrow$ pop `0`, push `1` $\rightarrow$ `dq = [1]` (`{3}`).
- **`i = 2` (`-1`):** push `2` $\rightarrow$ `dq = [1, 2]` (`{3, -1}`). `i >= 2` $\rightarrow$ emit `nums[1] = 3`.
- **`i = 3` (`-3`):** `front (1) > 3 - 3 (0)` valid; push `3` $\rightarrow$ `dq = [1, 2, 3]` (`{3, -1, -3}`) $\rightarrow$ emit `nums[1] = 3`.
- **`i = 4` (`5`):** `front (1) <= 4 - 3 (1)` $\rightarrow$ pop `1` (expired); pop `3, 2` (smaller than `5`); push `4` $\rightarrow$ `dq = [4]` (`{5}`) $\rightarrow$ emit `5`.
- **`i = 5` (`3`):** push `5` $\rightarrow$ `dq = [4, 5]` (`{5, 3}`) $\rightarrow$ emit `5`.
- **`i = 6` (`6`):** pop `5, 4`; push `6` $\rightarrow$ `dq = [6]` (`{6}`) $\rightarrow$ emit `6`.
- **`i = 7` (`7`):** pop `6`; push `7` $\rightarrow$ `dq = [7]` (`{7}`) $\rightarrow$ emit `7`.

**Final Output:** `{3, 3, 5, 5, 6, 7}`

### 4. Why This Works

At every iteration `i`:
- All indices in `dq` lie within `[max(0, i - k + 1), i]` in strictly increasing index order.
- Their corresponding values `nums[dq[0]] > nums[dq[1]] > ...` are strictly decreasing, so `dq.front()` is the largest element in the window.
- Every index `0..n-1` is pushed into `dq` once and popped at most once, yielding $O(n)$ total work.

### 5. Important Edge Cases

- **`k == 1`:** Every element is its own window; deque always holds 1 element and returns a copy of `nums`.
- **Duplicate maxima in window:** `nums = {5, 5, 5}`, `k = 2` $\rightarrow$ `<=` pops the older `5` and keeps the newer index `i`, extending its lifetime in the window properly.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Amortized $O(1)$ per element—each index enters and leaves the deque at most once. |
| **Space** | $O(k)$ | The deque stores at most `k` indices at any point (excluding output `res`). |

&gt; **Interview Pattern:** Monotonic Deque for Sliding Extrema. Whenever you need `min` or `max` over a moving window in $O(n)$ time, store indices in a `deque<int>`, evicting expired front indices and dominated back indices.
