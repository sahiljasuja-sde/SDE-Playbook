---
title: Peak Index in a Mountain Array
order: 14
subsection: Binary Search
difficulty: Medium
leetcode: https://leetcode.com/problems/peak-index-in-a-mountain-array/
tags: [dsa, cpp, binary-search, mountain-array]
---

# LeetCode 852 — Peak Index in a Mountain Array

**LeetCode:** [Peak Index in a Mountain Array](https://leetcode.com/problems/peak-index-in-a-mountain-array/)

## Problem

An array `arr` of length $\ge 3$ is a **mountain** if there exists a peak index `p` (`0 < p < arr.size() - 1`) such that elements strictly increase from `0` to `p` and strictly decrease from `p` to `arr.size() - 1`. Return the peak index `p` in $O(\log n)$ time.

**Example:**
```text
Input:  arr = {1, 4, 9, 15, 11, 6, 2}
Output: 3
Explanation: arr[3] = 15 is the unique peak of the mountain.
```

---

## Optimal Approach: Local Slope Binary Search

### 1. Core Intuition

Inspect the local slope between `arr[mid]` and `arr[mid + 1]`:
- If `arr[mid] < arr[mid + 1]`, we are on the **strictly ascending** left slope, so the peak lies strictly to the right: `low = mid + 1`.
- If `arr[mid] > arr[mid + 1]`, we are either **at the peak** or on the **strictly descending** right slope, so the peak is at or to the left of `mid`: `high = mid`.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int peakIndexInMountainArray(vector<int>& arr) {
        int low = 1;
        int high = static_cast<int>(arr.size()) - 2;

        while (low < high) {
            int mid = low + (high - low) / 2;

            if (arr[mid] < arr[mid + 1]) {
                low = mid + 1;
            } else {
                high = mid;
            }
        }

        return low;
    }
};
```

### 3. Detailed Dry Run

**Input:** `arr = {1, 4, 9, 15, 11, 6, 2}` (`n = 7`, initial `[low, high] = [1, 5]`)

- **Step 1:** `low = 1, high = 5` $\rightarrow$ `mid = 3`.
  - `arr[3] (15) < arr[4] (11)` is `false` $\rightarrow$ `high = 3`.
- **Step 2:** `low = 1, high = 3` $\rightarrow$ `mid = 2`.
  - `arr[2] (9) < arr[3] (15)` is `true` $\rightarrow$ `low = 3`.
- **Termination:** `low == high == 3` $\rightarrow$ return `3`.

### 4. Why This Works

The problem guarantees `0 < p < n - 1`, so restricting `[low, high]` to `[1, n - 2]` ensures `mid + 1` is always a valid index (`<= n - 2`) and `arr[mid] < arr[mid + 1]` forms a clean `TTT...FFF` predicate whose first `false` is `p`.

### 5. Important Edge Cases

- **Minimum mountain length `n = 3`:** `arr = {0, 10, 5}` $\rightarrow$ `low = 1, high = 1`, loop skips and returns `1`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(\log n)$ | Halves `[low, high]` on every step. |
| **Space** | $O(1)$ | Constant scalar variables. |

&gt; **Interview Pattern:** Unimodal Slope Binary Search. Compare `arr[mid]` with `arr[mid + 1]` to follow the uphill gradient toward the peak in $O(\log n)$.
