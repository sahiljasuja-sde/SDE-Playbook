---
title: Kth Largest Element in an Array – LeetCode 215 (Medium)
order: 4
subsection: DSA
---

# Kth Largest Element in an Array – LeetCode 215 (Medium)

* **LeetCode Link:** [LeetCode 215 – Kth Largest Element in an Array](https://leetcode.com/problems/kth-largest-element-in-an-array/)
* **Section & Pattern:** Section C – Heaps / K-Way Merge | Pattern C2 – Top-K Min-Heap
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Meta, Microsoft, Google, Apple, Bloomberg, TikTok, Uber

---

## 1. Problem Statement
Given an integer array `nums` and an integer `k`, **return the `k`-th largest element in the array** (`1`-indexed in sorted descending order).

Note that it is the **`k`-th largest element in the sorted order**, not the `k`-th distinct element. Can you solve it without sorting the whole array?

### Examples
* **Example 1:** `nums = [3, 2, 1, 5, 6, 4], k = 2` $\rightarrow$ Sorted descending: `[6, 5, 4, 3, 2, 1]` $\rightarrow$ 2nd largest is **`5`**.
* **Example 2:** `nums = [3, 2, 3, 1, 2, 4, 5, 5, 6], k = 4` $\rightarrow$ Output: **`4`**.

---

## 2. Key Intuition: Bounded Min-Heap of Size `k`

To keep track of the **`k` largest elements** seen so far:
1. Maintain a **min-heap** (`priority_queue<int, vector<int>, greater<int>> minHeap`) of **at most size `k`**.
2. For each `num` in `nums`:
   * Push `num` into `minHeap`.
   * If `minHeap.size() > k`, `pop()` `minHeap.top()`—evicting the smallest element among the current `k + 1` candidates.
3. Once all elements are processed, `minHeap.top()` is the **smallest of the `k` largest elements**, which by definition is the **`k`-th largest element**!

---

## 3. Detailed Step-by-Step Walkthrough

Consider `nums = [3, 2, 1, 5, 6, 4], k = 2`:
* Push `3` $\to$ `[3]` (size 1).
* Push `2` $\to$ `[2, 3]` (size 2).
* Push `1` $\to$ `[1, 2, 3]` (size 3 > 2) $\to$ pop `1` $\to$ `[2, 3]`.
* Push `5` $\to$ `[2, 3, 5]` (size 3 > 2) $\to$ pop `2` $\to$ `[3, 5]`.
* Push `6` $\to$ `[3, 5, 6]` (size 3 > 2) $\to$ pop `3` $\to$ `[5, 6]`.
* Push `4` $\to$ `[4, 5, 6]` (size 3 > 2) $\to$ pop `4` $\to$ `[5, 6]`.
* Top of min-heap = **`5`**.

---

## 4. C++ Solution ($O(N \log k)$ Time, $O(k)$ Space)

```cpp
#include <vector>
#include <queue>
using namespace std;

class Solution {
public:
    int findKthLargest(vector<int>& nums, int k) {
        priority_queue<int, vector<int>, greater<int>> minHeap;

        for (int num : nums) {
            minHeap.push(num);
            if (static_cast<int>(minHeap.size()) > k) {
                minHeap.pop();
            }
        }

        return minHeap.top();
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N \log k)$ — each of the N elements is pushed and at most N - k elements are popped from a heap of size at most k.

**Space Complexity:** $O(k)$ for the min-heap.

## 6. Common Mistakes to Avoid

Using a max-heap of size k instead of a min-heap of size k: A max-heap keeps the k smallest elements, so popping keeps the smallest rather than evicting them.

## 7. Interview Follow-Ups & Q&A

**Q:** What is the average time complexity of Quickselect, and when can it degrade?

**A:** Quickselect averages $O(N)$ time (O(1) space), but can degrade to $O(N^2)$ on adversarial inputs unless randomized or median-of-medians pivot selection is used (std::nth_element in C++ is typically introsort-based).
---
