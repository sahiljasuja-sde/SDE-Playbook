---
title: Sliding Window Maximum
order: 23
subsection: "Two Pointers & Sliding Window"
difficulty: Hard
leetcode: https://leetcode.com/problems/sliding-window-maximum/
tags: [dsa, cpp, faang-160, sliding-window, monotonic-queue, deque]
---

# LeetCode 239 — Sliding Window Maximum

**LeetCode:** [Sliding Window Maximum](https://leetcode.com/problems/sliding-window-maximum/)

## Problem

You are given an array of integers `nums` and a sliding window of size `k` moving from the very left of the array to the very right by one position at a time. Return the **maximum value** in each sliding window.

**Example:**
```text
Input:  nums = {1, 3, -1, -3, 5, 3, 6, 7}, k = 3
Output: {3, 3, 5, 5, 6, 7}
Explanation: A monotonic decreasing deque maintains candidate indices so the front is always the window maximum.
```

---

## Optimal Approach: Monotonic Decreasing Index Deque

### 1. Core Intuition

If index `j < i` has `nums[j] <= nums[i]`, then `nums[j]` expires *earlier* than `nums[i]` and is *no larger* than `nums[i]`—meaning `nums[j]` can **never** be the maximum of any current or future window! Maintain a `deque<int> dq` of candidate indices whose values are strictly decreasing from front to back:
1. **Evict expired front:** While `!dq.empty() && dq.front() <= i - k`, `dq.pop_front()`.
2. **Maintain decreasing monotonicity:** While `!dq.empty() && nums[dq.back()] <= nums[i]`, `dq.pop_back()`.
3. Push `dq.push_back(i)`.
4. Once `i >= k - 1`, record `res.push_back(nums[dq.front()])`.

### 2. Optimal C++ Solution

```cpp
#include <deque>
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> maxSlidingWindow(vector<int>& nums, int k) {
        int n = static_cast<int>(nums.size());
        deque<int> dq;
        vector<int> res;
        res.reserve(n - k + 1);

        for (int i = 0; i < n; ++i) {
            while (!dq.empty() && dq.front() <= i - k) {
                dq.pop_front();
            }
            while (!dq.empty() && nums[dq.back()] <= nums[i]) {
                dq.pop_back();
            }
            dq.push_back(i);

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

- `i = 0 (1)`: `dq = [0]`.
- `i = 1 (3)`: pops `0`, `dq = [1]`.
- `i = 2 (-1)`: `dq = [1, 2]` $\rightarrow$ emit `nums[1] = 3`.
- `i = 3 (-3)`: `dq = [1, 2, 3]` $\rightarrow$ emit `nums[1] = 3`.
- `i = 4 (5)`: `1 <= 4 - 3` popped from front; `3, 2` popped from back; `dq = [4]` $\rightarrow$ emit `5`.
- `i = 5 (3)`: `dq = [4, 5]` $\rightarrow$ emit `5`.
- `i = 6 (6)`: pops `5, 4`, `dq = [6]` $\rightarrow$ emit `6`.
- `i = 7 (7)`: pops `6`, `dq = [7]` $\rightarrow$ emit `7`.

**Final Output:** `{3, 3, 5, 5, 6, 7}`

### 4. Why This Works

Every index is pushed onto `dq` once and popped at most once (either from the front on expiration or from the back when dominated), yielding amortized $O(1)$ per step.

### 5. Important Edge Cases & Follow-Ups

- **`k == 1`:** Every element immediately replaces the previous front and outputs `nums` unchanged.
- **Follow-up — Max Heap alternative:** Storing `(nums[i], i)` in `priority_queue` with lazy expiration takes $O(n \log n)$ time and $O(n)$ space, compared to $O(n)$ time and $O(k)$ space with a monotonic deque.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Each index is pushed once and popped at most once across the entire array. |
| **Space** | $O(k)$ | Deque holds at most $k$ active indices inside the current window. |

> **Interview Pattern:** Monotonic Decreasing Index Deque (`dq.front() <= i - k` + `nums[dq.back()] <= nums[i]`). Always store **indices** (not raw values) so window expiration is exact.
