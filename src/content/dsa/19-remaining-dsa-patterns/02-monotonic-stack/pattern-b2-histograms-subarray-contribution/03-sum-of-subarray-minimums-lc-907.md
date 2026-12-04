---
title: Sum of Subarray Minimums – LeetCode 907 (Medium)
order: 4
subsection: DSA
---

# Sum of Subarray Minimums – LeetCode 907 (Medium)

* **LeetCode Link:** [LeetCode 907 – Sum of Subarray Minimums](https://leetcode.com/problems/sum-of-subarray-minimums/)
* **Section & Pattern:** Section B – Monotonic Stack | Pattern B2 – Subarray Contribution Technique
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Meta, Microsoft, Google, Bloomberg, ByteDance

---

## 1. Problem Statement
Given an array of integers `arr`, **find the sum of `min(b)`**, where `b` ranges over **every (contiguous) subarray** of `arr`.

Since the answer may be large, **return the answer modulo `10^9 + 7`**.

### Examples
* **Example 1:** `arr = [3, 1, 2, 4]`
  * Subarrays of length 1: `[3](3), [1](1), [2](2), [4](4)` $\to$ sum `10`
  * Subarrays of length 2: `[3,1](1), [1,2](1), [2,4](2)` $\to$ sum `4`
  * Subarrays of length 3: `[3,1,2](1), [1,2,4](1)` $\to$ sum `2`
  * Subarrays of length 4: `[3,1,2,4](1)` $\to$ sum `1`
  * Total = `10 + 4 + 2 + 1` = **`17`**.

---

## 2. Key Intuition: Contribution of Each Element & Avoiding Duplicate Tie Counts

Instead of iterating over all $\frac{N(N+1)}{2}$ subarrays, ask: **In how many contiguous subarrays is `arr[i]` the minimum element?**

Suppose `arr[i]` can extend left by `leftCount` steps (until an element `< arr[i]` is encountered) and right by `rightCount` steps (until an element `<= arr[i]` is encountered):
* Number of valid left start indices is `leftCount` (`1` to `leftCount` elements ending at `i`).
* Number of valid right end indices is `rightCount` (`1` to `rightCount` elements starting at `i`).
* Total subarrays where `arr[i]` is chosen as the minimum = **`leftCount * rightCount`**, contributing **`arr[i] * leftCount * rightCount`** to the total sum!

### Crucial Tie-Breaking Rule (No Double Counting!)
If two indices `i < j` have the **exact same value** (`arr[i] == arr[j]`), a subarray containing both `i` and `j` as its minimum must be claimed by **only one** of them:
* Use **strict `arr[i] <= arr[st.top()]`** when popping on the right (`rightCount = i - poppedIdx`), and **non-strict** on the left (`leftCount = poppedIdx - prevSmallerIdx`, where `prevSmallerIdx` is the top of the stack after popping, or `-1` if empty).
* That way, the **leftmost** duplicate (`i`) claims subarrays that include `i` and stop before `j`, while the **rightmost** duplicate (`j`) claims subarrays that start after `i` and include `j`—zero overlap and zero omissions!

---

## 3. Detailed Step-by-Step Walkthrough

Consider `arr = [3, 1, 2, 4]` (with sentinel `0` at index `4` to flush remaining elements):
* `i = 0` (`3`): push `0`. Stack: `[0]`.
* `i = 1` (`1`): `1 <= arr[0] (3)` $\to$ pop `0` (`val = 3`). `leftCount = 0 - (-1) = 1`, `rightCount = 1 - 0 = 1` $\to$ contribution `3 * 1 * 1 = 3`. Push `1`. Stack: `[1]`.
* `i = 2` (`2`): `2 > arr[1] (1)` $\to$ push `2`. Stack: `[1, 2]`.
* `i = 3` (`4`): `4 > arr[2] (2)` $\to$ push `3`. Stack: `[1, 2, 3]`.
* `i = 4` (sentinel `0`):
  * Pop `3` (`val = 4`): `leftCount = 3 - 2 = 1`, `rightCount = 4 - 3 = 1` $\to$ `4 * 1 * 1 = 4`.
  * Pop `2` (`val = 2`): `leftCount = 2 - 1 = 1`, `rightCount = 4 - 2 = 2` $\to$ `2 * 1 * 2 = 4`.
  * Pop `1` (`val = 1`): `leftCount = 1 - (-1) = 2`, `rightCount = 4 - 1 = 3` $\to$ `1 * 2 * 3 = 6`.
* Sum = `3 + 4 + 4 + 6` = **`17`**.

---

## 4. C++ Solution ($O(N)$ Time, $O(N)$ Space)

```cpp
#include <vector>
#include <stack>
using namespace std;

class Solution {
public:
    int sumSubarrayMins(vector<int>& arr) {
        constexpr long long MOD = 1000000007LL;
        int n = static_cast<int>(arr.size());

        // Append sentinel `0` (smaller than any valid element in `arr`) to flush stack
        arr.push_back(0);
        stack<int> st; // Increasing stack of indices
        long long totalSum = 0;

        for (int i = 0; i <= n; ++i) {
            while (!st.empty() && arr[i] <= arr[st.top()]) {
                int midIdx = st.top();
                st.pop();

                int leftIdx = st.empty() ? -1 : st.top();
                long long leftCount = midIdx - leftIdx;
                long long rightCount = i - midIdx;

                long long contrib = (static_cast<long long>(arr[midIdx]) * leftCount) % MOD;
                contrib = (contrib * rightCount) % MOD;
                totalSum = (totalSum + contrib) % MOD;
            }
            st.push(i);
        }

        arr.pop_back(); // Restore original `arr`
        return static_cast<int>(totalSum);
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N)$ — each element is pushed once and popped at most once.

**Space Complexity:** $O(N)$ — stack holds at most $N + 1$ indices.

## 6. Common Mistakes to Avoid

- **Using < on both left and right boundaries when ties exist:** Double-counts subarrays containing tied minimum elements.

Multiplying arr[mid
- **Idx] * leftCount * rightCount in 32-bit int before taking % MOD:** Overflows int for large arrays/values; always use long long and take % MOD.

## 7. Interview Follow-Ups & Q&A

**Q:** How does this lead directly to LeetCode 2104 (Sum of Subarray Ranges)?

**A:** Because every subarray has a well-defined max - min, the sum of (max - min) over all subarrays equals sumSubarrayMaxs(nums) - sumSubarrayMins(nums), where sumSubarrayMaxs uses a decreasing stack with the exact same contribution formula

---

Reply **`next`** for **Batch 10** (completing **Pattern B2** with **#4 Sum of Subarray Ranges (LC 2104)**, **#5 Trapping Rain Water (LC 42)**, **#6 Maximum Subarray Min-Product (LC 1856)**, **#7 Sum of Total Strength of Wizards (LC 2281)**, and **#8 132 Pattern (LC 456)**)!
