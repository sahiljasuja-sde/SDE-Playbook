---
title: Merge Sorted Array – LeetCode 88 (Easy)
order: 7
subsection: DSA
---

# Merge Sorted Array – LeetCode 88 (Easy)

* **LeetCode Link:** [LeetCode 88 – Merge Sorted Array](https://leetcode.com/problems/merge-sorted-array/)
* **Section & Pattern:** Pattern 3 – K-Way Merge | Backward Two-Pointer Merge in Place
* **Difficulty:** Easy
* **Priority:** **P1 – Must Do**
* **Companies:** Meta, Amazon, Microsoft, Google, Apple, Bloomberg, Adobe

---

## 1. Problem Statement
You are given two integer arrays `nums1` and `nums2`, sorted in **non-decreasing order**, and two integers `m` and `n`, representing the number of elements in `nums1` and `nums2` respectively.

**Merge `nums1` and `nums2` into a single array sorted in non-decreasing order.**

The final sorted array should **not be returned by the function**, but instead be **stored inside the array `nums1`**. To accommodate this, `nums1` has a length of `m + n`, where the first `m` elements denote the elements that should be merged, and the last `n` elements are set to `0` and should be ignored.

### Examples
* **Example 1:** `nums1 = [1,2,3,0,0,0], m = 3, nums2 = [2,5,6], n = 3` $\rightarrow$ `nums1` becomes **`[1,2,2,3,5,6]`**.
* **Example 2:** `nums1 = [1], m = 1, nums2 = [], n = 0` $\rightarrow$ `nums1` becomes **`[1]`**.
* **Example 3:** `nums1 = [0], m = 0, nums2 = [1], n = 1` $\rightarrow$ `nums1` becomes **`[1]`**.

---

## 2. Key Intuition: Fill Back-to-Front from Index `m + n - 1`

Merging forward from index `0` would overwrite unread elements in `nums1[0 .. m - 1]`. Because the **back** of `nums1` (`m .. m + n - 1`) is empty buffer space, filling **backward from `writeIdx = m + n - 1`** never clobbers any valid element:
* Set `p1 = m - 1` (last valid element of `nums1`), `p2 = n - 1` (last element of `nums2`), and `writeIdx = m + n - 1`.
* While `p2 >= 0`:
  * If `p1 >= 0 && nums1[p1] > nums2[p2]`:
    * `nums1[writeIdx--] = nums1[p1--];`
  * Else:
    * `nums1[writeIdx--] = nums2[p2--];`
* Notice we only need `while (p2 >= 0)`: if `p2` finishes first (`p2 < 0`), any remaining elements in `nums1[0 .. p1]` are **already** in their final positions at the front of `nums1`!

---

## 3. Detailed Step-by-Step Walkthrough

Consider `nums1 = [1,2,3,0,0,0], m = 3, nums2 = [2,5,6], n = 3` (`p1 = 2, p2 = 2, writeIdx = 5`):
* `p1=2 (3)` vs `p2=2 (6)`: `6` is larger $\to$ `nums1[5] = 6` (`writeIdx=4, p2=1`).
* `p1=2 (3)` vs `p2=1 (5)`: `5` is larger $\to$ `nums1[4] = 5` (`writeIdx=3, p2=0`).
* `p1=2 (3)` vs `p2=0 (2)`: `3` is larger $\to$ `nums1[3] = 3` (`writeIdx=2, p1=1`).
* `p1=1 (2)` vs `p2=0 (2)`: `2` placed $\to$ `nums1[2] = 2` (`writeIdx=1, p2=-1`).
* Loop ends (`p2 < 0`), leaving `[1, 2, 2, 3, 5, 6]`.

---

## 4. C++ Solution ($O(m + n)$ Time, $O(1)$ Space)

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    void merge(vector<int>& nums1, int m, vector<int>& nums2, int n) {
        int p1 = m - 1;
        int p2 = n - 1;
        int writeIdx = m + n - 1;

        while (p2 >= 0) {
            if (p1 >= 0 && nums1[p1] > nums2[p2]) {
                nums1[writeIdx] = nums1[p1];
                --p1;
            } else {
                nums1[writeIdx] = nums2[p2];
                --p2;
            }
            --writeIdx;
        }
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(m + n)$ — each element from nums1 and nums2 is inspected/written at most once.

**Space Complexity:** $O(1)$ auxiliary space — merged strictly in place inside nums1.

## 6. Common Mistakes to Avoid

Checking nums1[p1] > nums2[p2] without checking p1 >= 0 first: Out-of-bounds read when m == 0 or all elements of nums1[0 .. m - 1] have already been moved.

## 7. Interview Follow-Ups & Q&A

**Q:** Why don't we need a trailing while (p1 >= 0) copy loop like in standard forward merge?

**A:** Because remaining elements at indices 0 .. p1 already live inside nums1 at their exact sorted indices.
---
