---
title: Next Greater Element I – LeetCode 496 (Easy)
order: 3
subsection: DSA
---

# Next Greater Element I – LeetCode 496 (Easy)

* **LeetCode Link:** [LeetCode 496 – Next Greater Element I](https://leetcode.com/problems/next-greater-element-i/)
* **Section & Pattern:** Section B – Monotonic Stack | Pattern B1 – Next Greater Element + Hash Map
* **Difficulty:** Easy
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Meta, Microsoft, Google, Apple, Bloomberg

---

## 1. Problem Statement
The **next greater element** of some element `x` in an array is the **first greater element** that is **to the right of `x`** in the same array.

You are given two **distinct 0-indexed** integer arrays `nums1` and `nums2`, where `nums1` is a subset of `nums2`.
For each `0 <= i < nums1.length`, find the index `j` such that `nums1[i] == nums2[j]` and determine the **next greater element of `nums2[j]` in `nums2`**. If there is no next greater element, then the answer for this query is `-1`.

Return an array `ans` of length `nums1.length` such that `ans[i]` is the next greater element as described above.

### Examples
* **Example 1:** `nums1 = [4, 1, 2], nums2 = [1, 3, 4, 2]`
  * In `nums2`: `4` has no greater element to its right (`-1`); `1` has next greater `3`; `2` has no greater element to its right (`-1`).
  * Output: `[-1, 3, -1]`
* **Example 2:** `nums1 = [2, 4], nums2 = [1, 2, 3, 4]`
  * In `nums2`: `2` has next greater `3`; `4` has no greater element to its right (`-1`).
  * Output: `[3, -1]`

---

## 2. Key Intuition

Because all elements in `nums2` are **distinct** and `nums1` is a subset of `nums2`:
1. Scan `nums2` once from left to right using a **monotonically decreasing stack** (`st`) of values.
2. Whenever `x = nums2[i]` is strictly greater than `st.top()`, `x` is the **next greater element** for `st.top()`:
   * Record `nextGreater[st.top()] = x;` in an `unordered_map<int, int>` and `st.pop()`.
3. Push `x` onto `st`. Any values remaining in `st` after the scan have no next greater element (`-1` by default).
4. Map each `val` in `nums1` to `nextGreater.count(val) ? nextGreater[val] : -1`.

---

## 3. Detailed Step-by-Step Walkthrough

Consider `nums2 = [1, 3, 4, 2]` and `nums1 = [4, 1, 2]`:
* `x = 1`: stack empty $\to$ push `1`. Stack: `[1]`.
* `x = 3`: `3 > 1` $\to$ pop `1`, `nextGreater[1] = 3`; push `3`. Stack: `[3]`.
* `x = 4`: `4 > 3` $\to$ pop `3`, `nextGreater[3] = 4`; push `4`. Stack: `[4]`.
* `x = 2`: `2 <= 4` $\to$ push `2`. Stack: `[4, 2]`.
* Query `nums1 = [4, 1, 2]`: `4` $\to$ `-1`, `1` $\to$ `3`, `2` $\to$ `-1` $\implies$ **`[-1, 3, -1]`**.

---

## 4. C++ Solution ($O(N + M)$ Time, $O(N)$ Space)

```cpp
#include <vector>
#include <stack>
#include <unordered_map>
using namespace std;

class Solution {
public:
    vector<int> nextGreaterElement(vector<int>& nums1, vector<int>& nums2) {
        unordered_map<int, int> nextGreater;
        stack<int> st; // Monotonically decreasing stack of values in `nums2`

        for (int num : nums2) {
            while (!st.empty() && num > st.top()) {
                nextGreater[st.top()] = num;
                st.pop();
            }
            st.push(num);
        }

        vector<int> ans;
        ans.reserve(nums1.size());
        for (int target : nums1) {
            auto it = nextGreater.find(target);
            ans.push_back((it != nextGreater.end()) ? it->second : -1);
        }

        return ans;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N + M)$ where $N = \text{nums2.size()}$ and $M = \text{nums1.size()}$.

**Space Complexity:** $O(N)$ for nextGreater and st.

## 6. Common Mistakes to Avoid

Looking up nums1[i] in nums2 via a nested loop for every query: Leads to $O(N \cdot M)$ instead of $O(N + M)$.

## 7. Interview Follow-Ups & Q&A

**Q:** How does this change if nums2 is circular?

**A:** Scan 2 * N steps using i % N and store indices on the stack (see LeetCode 503 – Next Greater Element II).
---
