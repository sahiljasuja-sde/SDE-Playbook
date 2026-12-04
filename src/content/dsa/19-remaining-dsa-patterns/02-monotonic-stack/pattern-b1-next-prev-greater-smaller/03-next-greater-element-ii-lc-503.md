---
title: Next Greater Element II – LeetCode 503 (Medium)
order: 4
subsection: DSA
---

# Next Greater Element II – LeetCode 503 (Medium)

* **LeetCode Link:** [LeetCode 503 – Next Greater Element II](https://leetcode.com/problems/next-greater-element-ii/)
* **Section & Pattern:** Section B – Monotonic Stack | Pattern B1 – Circular Next Greater Element
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Meta, Microsoft, Google, Apple, Bloomberg

---

## 1. Problem Statement
Given a **circular integer array** `nums` (i.e., the next element of `nums[nums.length - 1]` is `nums[0]`), return the **next greater number** for every element in `nums`.

The **next greater number** of a number `x` is the **first greater number** to its traversing-order next in the array, which means you could search **circularly** to find its next greater number. If it doesn't exist, return `-1` for this number.

### Examples
* **Example 1:** `nums = [1, 2, 1]` $\rightarrow$ Output: `[2, -1, 2]`
  * For index `0` (`1`): next greater is `2` at index `1`.
  * For index `1` (`2`): no element greater than `2` anywhere $\to$ `-1`.
  * For index `2` (`1`): wrapping around circularly, next greater is `2` at index `1`.
* **Example 2:** `nums = [1, 2, 3, 4, 3]` $\rightarrow$ Output: `[2, 3, 4, -1, 4]`

---

## 2. Key Intuition: Unrolling One Circular Pass (`2 * N` Steps with `i % N`)

In a linear array, elements at the right end (`[4, 3]`) can only look further right. In a **circular** array of length `n`, walking forward from any index `idx` can wrap around up to `n - 1` steps further:
* Iterate `step` from `0` to `2 * n - 1` and set `idx = step % n`.
* Pop any `prevIdx` on the decreasing stack where `nums[idx] > nums[prevIdx]`, setting `ans[prevIdx] = nums[idx]`.
* **Only push `idx` onto the stack when `step < n`:** During the first `n` steps (`step < n`), every index `0 .. n - 1` gets pushed once; during the second pass (`n <= step < 2 * n`), we only resolve remaining smaller elements on the stack without pushing duplicate indices a second time!

---

## 3. Detailed Step-by-Step Walkthrough

Consider `nums = [1, 2, 1]` (`n = 3`), `ans` initialized to `[-1, -1, -1]`:
* `step = 0` (`idx = 0`, `val = 1`): push `0`. Stack: `[0]`.
* `step = 1` (`idx = 1`, `val = 2`): `2 > nums[0]` $\to$ pop `0`, `ans[0] = 2`; push `1`. Stack: `[1]`.
* `step = 2` (`idx = 2`, `val = 1`): `1 <= nums[1]` $\to$ push `2`. Stack: `[1, 2]`.
* `step = 3` (`idx = 0`, `val = 1`): `1 <= nums[2]` (do not push since `step >= 3`).
* `step = 4` (`idx = 1`, `val = 2`): `2 > nums[2]` $\to$ pop `2`, `ans[2] = 2`; `2 <= nums[1]`.
* `step = 5` (`idx = 2`, `val = 1`): nothing popped.
* Index `1` remains `-1` $\implies$ **`[2, -1, 2]`**.

---

## 4. C++ Solution ($O(N)$ Time, $O(N)$ Space)

```cpp
#include <vector>
#include <stack>
using namespace std;

class Solution {
public:
    vector<int> nextGreaterElements(vector<int>& nums) {
        int n = static_cast<int>(nums.size());
        vector<int> ans(n, -1);
        stack<int> st; // Decreasing stack of indices in `0 .. n - 1`

        for (int step = 0; step < 2 * n; ++step) {
            int idx = step % n;
            int val = nums[idx];

            while (!st.empty() && val > nums[st.top()]) {
                ans[st.top()] = val;
                st.pop();
            }

            if (step < n) {
                st.push(idx);
            }
        }

        return ans;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N)$ — loops 2 * N times, and each of the $N$ indices is pushed once and popped at most once.

**Space Complexity:** $O(N)$ — ans and st each hold at most $N$ elements.

## 6. Common Mistakes to Avoid

Pushing idx when step >= n: Pushes the same index onto the stack twice, wasting space and time.

## 7. Interview Follow-Ups & Q&A

**Q:** Why does ans initialize to -1?

**A:** Any element still remaining on the stack after 2 * N steps has no strictly greater element anywhere in the circular array.
---
