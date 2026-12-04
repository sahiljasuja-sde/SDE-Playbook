---
title: Maximum Subarray Min-Product – LeetCode 1856 (Medium)
order: 7
subsection: DSA
---

# Maximum Subarray Min-Product – LeetCode 1856 (Medium)

* **LeetCode Link:** [LeetCode 1856 – Maximum Subarray Min-Product](https://leetcode.com/problems/maximum-subarray-min-product/)
* **Section & Pattern:** Section B – Monotonic Stack | Pattern B2 – Monotonic Stack Span + Prefix Sum
* **Difficulty:** Medium
* **Priority:** **P2 – Important**
* **Companies:** Google, Amazon, Meta, Microsoft, ByteDance

---

## 1. Problem Statement
The **min-product** of a non-empty array is equal to the **minimum value in that array multiplied by the array's sum**.
* For example, `[6, 2, 4, 5, 4, 5]` has minimum `2` and sum `6 + 2 + 4 + 5 + 4 + 5 = 26`, so its min-product is `2 * 26 = 52`.

Given an array of integers `nums`, **return the maximum min-product of any non-empty subarray of `nums`**. Since the answer may be large, **return the answer modulo `10^9 + 7`**.

Note that the min-product should be **maximized before performing the modulo operation** (do **not** take `% MOD` until returning the final result!).

### Examples
* **Example 1:** `nums = [1, 2, 3, 2]` $\rightarrow$ Subarray `[2, 3, 2]` has min `2` and sum `7` (`2 * 7 = 14`); subarray `[3]` has `3 * 3 = 9`; subarray `[2, 3, 2]` vs `[1,2,3,2]` (`1 * 8 = 8`) $\rightarrow$ Output: **`14`**.

---

## 2. Key Intuition: Maximal Subarray Where `nums[mid]` Is the Minimum

For a fixed element `nums[mid]`, to **maximize** `nums[mid] * subarraySum`, we want the **widest possible contiguous subarray** `[L .. R]` containing `mid` in which `nums[mid]` is the **minimum element**:
* `L = prevSmallerIdx + 1` (first index to the right of the nearest element `< nums[mid]`, or `0` if none exists).
* `R = nextSmallerIdx - 1` (first index to the left of the nearest element `< nums[mid]`, or `n - 1` if none exists).
* Using a **prefix sum** array `pref` of size `n + 1` (`pref[k] = sum of nums[0 .. k - 1]`), the subarray sum on `[L .. R]` is `pref[R + 1] - pref[L]` in **$O(1)$** time!
* Candidate min-product = `static_cast<long long>(nums[mid]) * (pref[R + 1] - pref[L])`.

---

## 3. Detailed Step-by-Step Walkthrough

Consider `nums = [1, 2, 3, 2]`, `pref = [0, 1, 3, 6, 8]`:
* When `i = 3` (`nums[3] = 2`) arrives and pops `idx = 2` (`nums[2] = 3`):
  * `prevSmallerIdx = 1` (`nums[1] = 2`) $\implies L = 2$.
  * `nextSmallerIdx = 3` $\implies R = 2$.
  * Subarray `[2 .. 2]` (`[3]`): sum `pref[3] - pref[2] = 3`, min-product `3 * 3 = 9`.
* At sentinel `i = 4` (`0`), popping `idx = 3` (`nums[3] = 2`):
  * `prevSmallerIdx = 0` (`nums[0] = 1`) $\implies L = 1$.
  * `nextSmallerIdx = 4` $\implies R = 3$.
  * Subarray `[1 .. 3]` (`[2, 3, 2]`): sum `pref[4] - pref[1] = 8 - 1 = 7`, min-product `2 * 7 = 14` (maximum!).

---

## 4. C++ Solution ($O(N)$ Time, $O(N)$ Space)

```cpp
#include <vector>
#include <stack>
#include <algorithm>
using namespace std;

class Solution {
public:
    int maxSumMinProduct(vector<int>& nums) {
        constexpr long long MOD = 1000000007LL;
        int n = static_cast<int>(nums.size());

        vector<long long> pref(n + 1, 0);
        for (int i = 0; i < n; ++i) {
            pref[i + 1] = pref[i] + nums[i];
        }

        stack<int> st; // Increasing stack of indices
        long long best = 0;

        for (int i = 0; i <= n; ++i) {
            int curVal = (i == n) ? 0 : nums[i];
            while (!st.empty() && curVal < nums[st.top()]) {
                int mid = st.top();
                st.pop();

                int left = st.empty() ? 0 : (st.top() + 1);
                int right = i - 1;
                long long rangeSum = pref[right + 1] - pref[left];
                long long candidate = static_cast<long long>(nums[mid]) * rangeSum;
                best = max(best, candidate);
            }
            st.push(i);
        }

        return static_cast<int>(best % MOD);
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N)$ — prefix sum construction and monotonic stack scan both run in linear time.

**Space Complexity:** $O(N)$ for pref and st.

## 6. Common Mistakes to Avoid

Taking % MOD inside best = max(best, ...): Modular values do not preserve ordering when maximizing ((a % M) > (b % M) does not imply a > b). Always maximize in long long first, then take % MOD once at return.

## 7. Interview Follow-Ups & Q&A

**Q:** How does this problem extend to summing min-strength across all subarrays rather than taking the maximum?

**A:** LeetCode 2281 (Sum of Total Strength of Wizards) sums min * sum over all subarrays in a minimum-dominated span using prefix sums of prefix sums!
---
