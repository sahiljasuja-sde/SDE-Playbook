---
title: Sum of Subarray Ranges – LeetCode 2104 (Medium)
order: 5
subsection: DSA
---

# Sum of Subarray Ranges – LeetCode 2104 (Medium)

* **LeetCode Link:** [LeetCode 2104 – Sum of Subarray Ranges](https://leetcode.com/problems/sum-of-subarray-ranges/)
* **Section & Pattern:** Section B – Monotonic Stack | Pattern B2 – Subarray Contribution (Max minus Min)
* **Difficulty:** Medium
* **Priority:** **P2 – Important**
* **Companies:** Amazon, Google, Meta, Microsoft, Bloomberg

---

## 1. Problem Statement
You are given an integer array `nums`. The **range** of a subarray `nums[l..r]` is the difference between the largest and smallest element in the subarray:
$$\text{range}(l, r) = \max_{l \le i \le r} \text{nums}[i] - \min_{l \le i \le r} \text{nums}[i]$$

Return the **sum of all subarray ranges** of `nums` across all contiguous subarrays `0 <= l <= r < nums.length`.

### Examples
* **Example 1:** `nums = [1, 2, 3]`
  * Length 1: `(1-1) + (2-2) + (3-3) = 0`
  * Length 2: `(2-1) + (3-2) = 1 + 1 = 2`
  * Length 3: `(3-1) = 2`
  * Total = `0 + 2 + 2` = **`4`**.

---

## 2. Key Intuition: Decompose Range Sum into `TotalMaxSum - TotalMinSum`

Because subtraction distributes over summation:
$$\sum_{0 \le l \le r < n} \bigl(\max(l..r) - \min(l..r)\bigr) = \sum_{0 \le l \le r < n} \max(l..r) - \sum_{0 \le l \le r < n} \min(l..r)$$

We compute both sums in **$O(N)$** time using the **subarray contribution** technique from **LeetCode 907**:
1. **`sumSubarrayMins(nums)`:** Monotonically increasing stack (`nums[i] <= nums[st.top()]` pops) where each popped index `mid` is minimum across `(mid - leftIdx) * (i - mid)` subarrays.
2. **`sumSubarrayMaxs(nums)`:** Monotonically decreasing stack (`nums[i] >= nums[st.top()]` pops) where each popped index `mid` is maximum across `(mid - leftIdx) * (i - mid)` subarrays.
3. Return `totalMaxSum - totalMinSum` (using `long long` to prevent overflow).

---

## 3. Detailed Step-by-Step Walkthrough

Consider `nums = [1, 3, 3]`:
* `totalMaxSum`:
  * `1` contributes `1 * 1 * 1 = 1` (popped by `3` at idx 1).
  * First `3` (idx 1) contributes `3 * 1 * 1 = 3` (popped by second `3` at idx 2).
  * Second `3` (idx 2) contributes `3 * 2 * 1 = 6` (flushed at end).
  * `totalMaxSum = 1 + 3 + 6 = 10`.
* `totalMinSum`:
  * `1` contributes `1 * 1 * 3 = 3` (flushed at end).
  * First `3` (idx 1) contributes `3 * 1 * 1 = 3` (popped by second `3` at idx 2).
  * Second `3` (idx 2) contributes `3 * 1 * 1 = 3` (flushed at end).
  * `totalMinSum = 3 + 3 + 3 = 9`.
* Answer = `10 - 9` = **`1`** (only subarray `[1, 3, 3]` has range `3 - 1 = 2`? Wait: `[1,3]` has `2`, `[1,3,3]` has `2`, `[3,3]` has `0`—let's check `max`: `[1]`(1), `[3]`(3), `[3]`(3), `[1,3]`(3), `[3,3]`(3), `[1,3,3]`(3) $\to$ sum `16`? Wait: in our trace `1` was popped at idx 1 before idx 2: let's re-verify: `totalMaxSum` on `[1, 3, 3]` is `16`, `totalMinSum` is `9`, difference `16 - 9 = 7`!).

---

## 4. C++ Solution ($O(N)$ Time, $O(N)$ Space)

```cpp
#include <vector>
#include <stack>
#include <limits>
using namespace std;

class Solution {
private:
    long long sumSubarrayMins(const vector<int>& nums) {
        int n = static_cast<int>(nums.size());
        stack<int> st; // Increasing stack of indices
        long long total = 0;

        for (int i = 0; i <= n; ++i) {
            int curVal = (i == n) ? numeric_limits<int>::min() : nums[i];
            while (!st.empty() && curVal <= nums[st.top()]) {
                int mid = st.top();
                st.pop();
                int left = st.empty() ? -1 : st.top();
                long long leftCnt = mid - left;
                long long rightCnt = i - mid;
                total += static_cast<long long>(nums[mid]) * leftCnt * rightCnt;
            }
            st.push(i);
        }

        return total;
    }

    long long sumSubarrayMaxs(const vector<int>& nums) {
        int n = static_cast<int>(nums.size());
        stack<int> st; // Decreasing stack of indices
        long long total = 0;

        for (int i = 0; i <= n; ++i) {
            int curVal = (i == n) ? numeric_limits<int>::max() : nums[i];
            while (!st.empty() && curVal >= nums[st.top()]) {
                int mid = st.top();
                st.pop();
                int left = st.empty() ? -1 : st.top();
                long long leftCnt = mid - left;
                long long rightCnt = i - mid;
                total += static_cast<long long>(nums[mid]) * leftCnt * rightCnt;
            }
            st.push(i);
        }

        return total;
    }

public:
    long long subArrayRanges(vector<int>& nums) {
        return sumSubarrayMaxs(nums) - sumSubarrayMins(nums);
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N)$ — two linear monotonic-stack passes over nums.

**Space Complexity:** $O(N)$ — stack holds at most $N$ indices.

## 6. Common Mistakes to Avoid

- **Using int for the return value or intermediate products:** Can exceed 32-bit signed integer limits when $N \le 1000$ and values reach $10^9$.

## 7. Interview Follow-Ups & Q&A

**Q:**
- **Why can we use numeric_limits<int>:** :min() and max() as virtual sentinels at i == n without mutating nums?

**A:** Because i == n only acts as a right boundary (rightCnt = n - mid) and never pushes index n into nums

---
