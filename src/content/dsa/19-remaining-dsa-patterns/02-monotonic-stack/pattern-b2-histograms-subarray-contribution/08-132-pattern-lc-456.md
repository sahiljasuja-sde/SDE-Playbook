---
title: 132 Pattern – LeetCode 456 (Medium)
order: 9
subsection: DSA
---

# 132 Pattern – LeetCode 456 (Medium)

* **LeetCode Link:** [LeetCode 456 – 132 Pattern](https://leetcode.com/problems/132-pattern/)
* **Section & Pattern:** Section B – Monotonic Stack | Pattern B2 – Reverse Scan + Monotonic Decreasing Stack
* **Difficulty:** Medium
* **Priority:** **P2 – Important**
* **Companies:** Amazon, Meta, Microsoft, Google, Bloomberg, ByteDance

---

## 1. Problem Statement
Given an array of `n` integers `nums`, a **132 pattern** is a subsequence of three integers `nums[i]`, `nums[j]`, and `nums[k]` such that:
$$i < j < k \quad \text{and} \quad \text{nums}[i] < \text{nums}[k] < \text{nums}[j]$$

Return `true` if there is a **132 pattern** in `nums`, otherwise return `false`.

### Examples
* **Example 1:** `nums = [1, 2, 3, 4]` $\rightarrow$ Output: **`false`**
* **Example 2:** `nums = [3, 1, 4, 2]` $\rightarrow$ Indices `(1, 2, 3)` give `nums[1] = 1 < nums[3] = 2 < nums[2] = 4` (`1 - 3 - 2` value pattern) $\rightarrow$ Output: **`true`**.
* **Example 3:** `nums = [-1, 3, 2, 0]` $\rightarrow$ `(-1, 3, 2)` and `(-1, 3, 0)`? Wait: `-1 < 2 < 3` (`-1, 1, 2` indices: `nums[0] = -1 < nums[2] = 2 < nums[1] = 3`) $\rightarrow$ Output: **`true`**.

---

## 2. Key Intuition: Scan Right-to-Left to Track Largest Valid `2` (`third`)

In `nums[i] < nums[k] < nums[j]` (`i < j < k`):
* `nums[j]` is the peak (`3`), `nums[k]` is the middle value (`2`), and `nums[i]` is the smallest (`1`).
* Scan **right to left** (`j` from `n - 1` down to `0`), maintaining:
  * `third` (`nums[k]`, the largest valid `2`-element seen so far that has a larger element `nums[j]` to its right), initialized to `INT_MIN`.
  * A **monotonically decreasing stack** `st` of candidate `3`-elements (`nums[j]`).
* At index `j` (`val = nums[j]`):
  1. If `val < third`: we have found `nums[j] < third` (`nums[i] < nums[k]`), where `third` was already popped by some element `> third` to the right of `j`—**return `true` immediately!**
  2. While `!st.empty() && val > st.top()`:
     * `st.top()` is smaller than `val` (`nums[j]`) and lies to `j`'s right, so `st.top()` becomes a valid `2`-element (`third = max(third, st.top())`)!
     * `st.pop();`
  3. Push `val` onto `st`.

---

## 3. Detailed Step-by-Step Walkthrough

Consider `nums = [3, 1, 4, 2]`, `third = INT_MIN`, `st = []`:
* `j = 3` (`2`): `2 < INT_MIN` (false); stack empty $\to$ push `2`. `st = [2]`, `third = -inf`.
* `j = 2` (`4`): `4 > st.top() (2)` $\to$ `third = max(-inf, 2) = 2`, pop `2`; push `4`. `st = [4]`, `third = 2`.
* `j = 1` (`1`): **`1 < third (2)`** is **TRUE**! Return **`true`**.

---

## 4. C++ Solution ($O(N)$ Time, $O(N)$ Space)

```cpp
#include <vector>
#include <stack>
#include <algorithm>
#include <limits>
using namespace std;

class Solution {
public:
    bool find132pattern(vector<int>& nums) {
        int n = static_cast<int>(nums.size());
        stack<int> st; // Decreasing stack of candidate `3`-elements (`nums[j]`)
        int third = numeric_limits<int>::min(); // Best `2`-element (`nums[k]`) so far

        for (int i = n - 1; i >= 0; --i) {
            if (nums[i] < third) {
                return true; // Found `nums[i] < third < some_popped_greater_element`
            }

            while (!st.empty() && nums[i] > st.top()) {
                third = max(third, st.top());
                st.pop();
            }

            st.push(nums[i]);
        }

        return false;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N)$ — each element is pushed once and popped at most once.

**Space Complexity:** $O(N)$ — stack holds at most $N$ elements.

## 6. Common Mistakes to Avoid

Updating third before checking if (nums[i] < third): Checking nums[i] < third first ensures third came from an element strictly to the right of i.

## 7. Interview Follow-Ups & Q&A

**Q:** Why do we want third to be as large as possible among valid 2-elements?

**A:** Because a larger third makes nums[i] < third easier to satisfy for future left elements nums[i].
---

Reply **`next`** for **Batch 11**: **Section B: Monotonic Stack — Pattern B3: Monotonic Deque & Sliding Window** (**Concept Guide + Sliding Window Maximum (LC 239), Longest Continuous Subarray With Absolute Diff Less Than or Equal to Limit (LC 1438)**)!
