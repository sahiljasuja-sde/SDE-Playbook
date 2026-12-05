---
title: Longest Continuous Subarray With Absolute Diff Less Than or Equal to Limit – LeetCode 1438 (Medium)
order: 3
subsection: DSA
---

# Longest Continuous Subarray With Absolute Diff Less Than or Equal to Limit – LeetCode 1438 (Medium)

* **LeetCode Link:** [LeetCode 1438 – Longest Continuous Subarray With Absolute Diff Less Than or Equal to Limit](https://leetcode.com/problems/longest-continuous-subarray-with-absolute-diff-less-than-or-equal-to-limit/)
* **Section & Pattern:** Section B – Monotonic Stack | Pattern B3 – Dual Monotonic Deques + Sliding Window
* **Difficulty:** Medium
* **Priority:** **P2 – Important**
* **Companies:** Google, Amazon, Meta, Microsoft, Bloomberg, ByteDance

---

## 1. Problem Statement
Given an array of integers `nums` and an integer `limit`, **return the size of the longest non-empty subarray** such that the **absolute difference between any two elements of this subarray is less than or equal to `limit`**.

In other words, for a subarray `nums[left .. right]`, we require:
$$\max_{l \le i \le r} \text{nums}[i] - \min_{l \le i \le r} \text{nums}[i] \le \text{limit}$$

### Examples
* **Example 1:** `nums = [8, 2, 4, 7], limit = 4`
  * `[8]`: diff `0 <= 4` (len 1)
  * `[2, 4, 7]`: max `7`, min `2`, diff `5 > 4` (invalid)
  * `[2, 4]`: diff `2 <= 4` (len 2); `[4, 7]`: diff `3 <= 4` (len 2)
  * Output: **`2`**.
* **Example 2:** `nums = [10, 1, 2, 4, 7, 2], limit = 5` $\rightarrow$ Subarray `[2, 4, 7, 2]?` Wait: max `7`, min `2`, diff `5 <= 5` has length `4` (`[2, 4, 7, 2]`)! Output: **`4`**.

---

## 2. Key Intuition: Dual Monotonic Deques + Shrinking Left Window Pointer

For any contiguous window `nums[left .. right]`, the maximum pairwise absolute difference between any two elements in the window is simply:
$$\text{windowMax} - \text{windowMin} = \text{nums}[\text{maxDq.front()}] - \text{nums}[\text{minDq.front()}]$$

Using **two monotonic deques** of indices:
1. `maxDq` (**monotonically decreasing** values): `nums[maxDq.front()]` is the current window's **maximum**.
2. `minDq` (**monotonically increasing** values): `nums[minDq.front()]` is the current window's **minimum**.
3. As `right` advances from `0` to `n - 1`:
   * Push `right` into `maxDq` (popping back while `nums[right] >= nums[maxDq.back()]`) and `minDq` (popping back while `nums[right] <= nums[minDq.back()]`).
   * While `nums[maxDq.front()] - nums[minDq.front()] > limit`:
     * Increment `++left` to shrink the window from the left.
     * If `maxDq.front() < left`, pop front from `maxDq`.
     * If `minDq.front() < left`, pop front from `minDq`.
   * Update `bestLen = max(bestLen, right - left + 1)`.

---

## 3. Detailed Step-by-Step Walkthrough

Consider `nums = [8, 2, 4, 7], limit = 4`:
* `right = 0` (`8`): `maxDq = [0]`, `minDq = [0]`. Diff `8 - 8 = 0 <= 4` $\to$ `len = 1` (`best = 1`).
* `right = 1` (`2`): `maxDq = [0, 1]`, `minDq = [1]`. Diff `8 - 2 = 6 > 4` $\to$ `left` becomes `1`; `maxDq.front() (0) < 1` so pop `0` from `maxDq`. Now `maxDq = [1]`, `minDq = [1]`, diff `2 - 2 = 0 <= 4` $\to$ `len = 1` (`best = 1`).
* `right = 2` (`4`): `maxDq = [2]`, `minDq = [1, 2]`. Diff `4 - 2 = 2 <= 4` $\to$ `len = 2` (`best = 2`).
* `right = 3` (`7`): `maxDq = [3]`, `minDq = [1, 2, 3]`. Diff `7 - 2 = 5 > 4` $\to$ `left` becomes `2`; `minDq.front() (1) < 2` so pop `1` from `minDq`. Now `maxDq = [3]`, `minDq = [2, 3]`, diff `7 - 4 = 3 <= 4` $\to$ `len = 2` (`best = 2`).
* Return **`2`**.

---

## 4. C++ Solution ($O(N)$ Time, $O(N)$ Space)

```cpp
#include <vector>
#include <deque>
#include <algorithm>
using namespace std;

class Solution {
public:
    int longestSubarray(vector<int>& nums, int limit) {
        int n = static_cast<int>(nums.size());
        deque<int> maxDq; // Decreasing values (front is max index)
        deque<int> minDq; // Increasing values (front is min index)

        int left = 0;
        int bestLen = 0;

        for (int right = 0; right < n; ++right) {
            while (!maxDq.empty() && nums[right] >= nums[maxDq.back()]) {
                maxDq.pop_back();
            }
            maxDq.push_back(right);

            while (!minDq.empty() && nums[right] <= nums[minDq.back()]) {
                minDq.pop_back();
            }
            minDq.push_back(right);

            while (!maxDq.empty() && !minDq.empty() &&
                   nums[maxDq.front()] - nums[minDq.front()] > limit) {
                ++left;
                if (maxDq.front() < left) {
                    maxDq.pop_front();
                }
                if (minDq.front() < left) {
                    minDq.pop_front();
                }
            }

            bestLen = max(bestLen, right - left + 1);
        }

        return bestLen;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N)$ — right and left each move across 0 .. n - 1 at most once, and each index enters and leaves maxDq and minDq at most once.

**Space Complexity:** $O(N)$ — each deque stores at most $N$ indices.

## 6. Common Mistakes to Avoid

Computing nums[maxDq.front()] - nums[minDq.front()] in int when values are near INT_MAX / INT_MIN: Casting to long long avoids signed integer overflow if constraints ever allow extreme values.

## 7. Interview Follow-Ups & Q&A

**Q:** Why is nums[maxDq.front()] - nums[minDq.front()] guaranteed to equal the maximum |nums[i] - nums[j]| over all left <= i, j <= right?

**A:** Because for any two elements x, y in [minVal, maxVal], |x - y| <= maxVal - minVal, and equality is achieved when x = maxVal and y = minVal.
---

That wraps up **Section A (Linked List)** and **Section B (Monotonic Stack)**! Reply **`next`** to begin **Section C: Sliding Window & Two Pointers**!
