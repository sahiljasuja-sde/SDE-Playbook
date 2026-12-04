---
title: Kth Largest Element in an Array
order: 69
subsection: "Heaps & Intervals"
difficulty: Medium
leetcode: https://leetcode.com/problems/kth-largest-element-in-an-array/
tags: [dsa, cpp, faang-160, heap, priority-queue, quickselect, arrays]
---

# LeetCode 215 — Kth Largest Element in an Array

**LeetCode:** [Kth Largest Element in an Array](https://leetcode.com/problems/kth-largest-element-in-an-array/)

## Problem

Given an integer array `nums` and an integer `k`, return the **$k$-th largest element** in the array (in sorted order, not the $k$-th distinct element).

**Example:**
```text
Input:  nums = {3, 2, 1, 5, 6, 4}, k = 2
Output: 5
Explanation: Sorted elements are {1, 2, 3, 4, 5, 6}; the 2nd largest element is 5.
```

---

## Optimal Approach: Bounded Size-$k$ Min-Heap Filter

### 1. Core Intuition

To track the top `k` largest elements in a single pass without sorting all $n$ elements, maintain a **Min-Heap** of capacity at most `k` holding the `k` largest elements seen so far:
1. Initialize `priority_queue<int, vector<int>, greater<int>> minHeap`.
2. For each `num` in `nums`:
   - Push `minHeap.push(num)`.
   - If `static_cast<int>(minHeap.size()) > k`, evict the smallest candidate via `minHeap.pop()` (since at least `k` elements currently in the heap are greater than or equal to it).
3. After scanning all elements, `minHeap.top()` is the smallest among the top `k` elements—i.e., the exact $k$-th largest element.

### 2. Optimal C++ Solution

```cpp
#include <functional>
#include <queue>
#include <vector>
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

### 3. Detailed Dry Run

**Input:** `nums = {3, 2, 1, 5, 6, 4}`, `k = 2`

- `3` $\rightarrow$ `minHeap = [3]`
- `2` $\rightarrow$ `minHeap = [2, 3]`
- `1` $\rightarrow$ size `3 > 2`, pops `1` $\rightarrow$ `minHeap = [2, 3]`
- `5` $\rightarrow$ size `3 > 2`, pops `2` $\rightarrow$ `minHeap = [3, 5]`
- `6` $\rightarrow$ size `3 > 2`, pops `3` $\rightarrow$ `minHeap = [5, 6]`
- `4` $\rightarrow$ size `3 > 2`, pops `4` $\rightarrow$ `minHeap = [5, 6]`
- Returns `minHeap.top() = 5`.

**Final Output:** `5`

### 4. Why This Works

Using a **Min-Heap** (rather than a Max-Heap) keeps the threshold gatekeeper at `top()` in $O(1)$ and caps heap height at $\log_2 k$, improving runtime from $O(n \log n)$ to $O(n \log k)$ and working cleanly on infinite data streams.

### 5. Important Edge Cases & Follow-Ups

- **Duplicate values (`nums = {3, 2, 3, 1, 2, 4, 5, 5, 6}, k = 4`):** Duplicates are retained in the heap and counted individually, returning `4`.
- **Follow-up — $O(n)$ average time, $O(1)$ space:** Use randomized **3-Way Quickselect** (Dutch National Flag partitioning around a random pivot) to find index `n - k` in $O(n)$ expected time without worst-case quadratic behavior on heavy duplicates.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \log k)$ | Performs $n$ heap insertions and at most $n - k$ pops on a heap of size $\le k + 1$. |
| **Space** | $O(k)$ | Min-heap stores at most $k + 1$ elements at any moment. |

> **Interview Pattern:** Inverted-Polarity Bounded Heap (use a **Min-Heap** of size $k$ for Top-$k$ Largest; use a **Max-Heap** of size $k$ for Top-$k$ Smallest).
