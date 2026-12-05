---
title: Sliding Window Maximum – LeetCode 239 (Hard)
order: 2
subsection: DSA
---

# Sliding Window Maximum – LeetCode 239 (Hard)

* **LeetCode Link:** [LeetCode 239 – Sliding Window Maximum](https://leetcode.com/problems/sliding-window-maximum/)
* **Section & Pattern:** Section B – Monotonic Stack | Pattern B3 – Monotonic Decreasing Deque
* **Difficulty:** Hard
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Google, Meta, Microsoft, Apple, Bloomberg, TikTok, ByteDance

---

## 1. Problem Statement
You are given an array of integers `nums`, and there is a **sliding window of size `k`** which is moving from the **very left of the array to the very right**. You can only see the `k` numbers in the window. Each time the sliding window moves right by **one position**.

Return the **max sliding window** (an array of length `n - k + 1` containing the maximum element of each window).

### Examples
* **Example 1:** `nums = [1, 3, -1, -3, 5, 3, 6, 7], k = 3`
  * `[1, 3, -1]` $\to$ `3`
  * `[3, -1, -3]` $\to$ `3`
  * `[-1, -3, 5]` $\to$ `5`
  * `[-3, 5, 3]` $\to$ `5`
  * `[5, 3, 6]` $\to$ `6`
  * `[3, 6, 7]` $\to$ `7`
  * Output: **`[3, 3, 5, 5, 6, 7]`**.

---

## 2. Key Intuition: Why a Monotonic Decreasing Deque Runs in $O(N)$

A max-heap (`priority_queue`) gives $O(N \log N)$ time, and lazy deletion still pops stale elements in $\log N$. A **monotonic decreasing deque** of indices gives **$O(1)$ amortized** per element because:
1. **Stale Front Eviction:** Any index `dq.front() <= i - k` is **no longer inside** the current window `[i - k + 1 .. i]`, so we `pop_front()`.
2. **Dominated Back Pruning:** If `nums[i] >= nums[dq.back()]`, then `nums[dq.back()]` is **smaller/equal** and **older** than `nums[i]`. Thus `nums[dq.back()]` can **never** be the maximum of any future window that includes `i`—so we `pop_back()`.
3. Because values decrease from `front()` to `back()`, **`nums[dq.front()]` is always the maximum** of the current window once `i >= k - 1`!

---

## 3. Detailed Step-by-Step Walkthrough

Consider `nums = [1, 3, -1, -3, 5, 3, 6, 7], k = 3`:

| `i` | `nums[i]` | Evict Front (`<= i-3`) | Pop Back (`<= nums[i]`) | Deque (`idx:val`) | Window Max (`i >= 2`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `0` | `1` | — | — | `[0:1]` | — |
| `1` | `3` | — | Pop `0:1` (`3 >= 1`) | `[1:3]` | — |
| `2` | `-1` | — | — | `[1:3, 2:-1]` | **`3`** (`nums[1]`) |
| `3` | `-3` | — | — | `[1:3, 2:-1, 3:-3]` | **`3`** (`nums[1]`) |
| `4` | `5` | Pop `1:3` (`1 <= 1`) | Pop `3:-3`, `2:-1` | `[4:5]` | **`5`** (`nums[4]`) |
| `5` | `3` | — | — | `[4:5, 5:3]` | **`5`** (`nums[4]`) |
| `6` | `6` | — | Pop `5:3`, `4:5` | `[6:6]` | **`6`** (`nums[6]`) |
| `7` | `7` | — | Pop `6:6` | `[7:7]` | **`7`** (`nums[7]`) |

Output: **`[3, 3, 5, 5, 6, 7]`**.

---

## 4. C++ Solution ($O(N)$ Time, $O(k)$ Space)

```cpp
#include <vector>
#include <deque>
using namespace std;

class Solution {
public:
    vector<int> maxSlidingWindow(vector<int>& nums, int k) {
        int n = static_cast<int>(nums.size());
        deque<int> dq; // Decreasing values; stores indices
        vector<int> result;
        result.reserve(n - k + 1);

        for (int i = 0; i < n; ++i) {
            // 1. Remove elements that have fallen out of the window `[i - k + 1 .. i]`
            while (!dq.empty() && dq.front() <= i - k) {
                dq.pop_front();
            }

            // 2. Remove elements smaller than or equal to current element from back
            while (!dq.empty() && nums[i] >= nums[dq.back()]) {
                dq.pop_back();
            }

            dq.push_back(i);

            // 3. Record maximum once the window reaches size `k`
            if (i >= k - 1) {
                result.push_back(nums[dq.front()]);
            }
        }

        return result;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N)$ — each of the $N$ indices enters dq once and leaves dq at most once (via pop_front or pop_back).

**Space Complexity:** $O(k)$ for dq (O(N - k + 1) for the output vector result).

## 6. Common Mistakes to Avoid

Checking dq.front() < i - k instead of dq.front() <= i - k: For k = 3 and i = 3, the window is [1, 2, 3], so index 0 (0 <= 3 - 3) is already expired and must be evicted.

## 7. Interview Follow-Ups & Q&A

**Q:** How would you adapt this to find the minimum of every sliding window of size k?

**A:** Flip the back-pruning condition to nums[i] <= nums[dq.back()] so the deque is monotonically increasing and nums[dq.front()] is always the window minimum.
---
