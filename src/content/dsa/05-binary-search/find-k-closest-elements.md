---
title: Find K Closest Elements
order: 12
subsection: Binary Search
difficulty: Medium
leetcode: https://leetcode.com/problems/find-k-closest-elements/
tags: [dsa, cpp, binary-search, sliding-window]
---

# LeetCode 658 — Find K Closest Elements

**LeetCode:** [Find K Closest Elements](https://leetcode.com/problems/find-k-closest-elements/)

## Problem

Given a sorted ascending integer array `arr`, and two integers `k` and `x`, return the `k` elements in `arr` closest to `x`, sorted in ascending order. An element `a` is closer to `x` than `b` if `|a - x| < |b - x|`, or if `|a - x| == |b - x|` and `a < b`.

**Example:**
```text
Input:  arr = {1, 2, 3, 4, 5}, k = 4, x = 3
Output: {1, 2, 3, 4}
Explanation: Distances to 3 are {2, 1, 0, 1, 2}; ties favor smaller elements (1 over 5).
```

---

## Optimal Approach: Binary Search for Left Window Start Index

### 1. Core Intuition

Because `arr` is sorted, the `k` closest elements always form a **contiguous subarray `arr[mid .. mid + k - 1]`** of length `k`, where the start index `mid` lies in `[0, n - k]`.

Compare the window starting at `mid` (`arr[mid .. mid + k - 1]`) against the window shifted one step right (`arr[mid + 1 .. mid + k]`). They share `k - 1` elements and differ only in `arr[mid]` vs `arr[mid + k]`:
- Compare `x - arr[mid]` against `arr[mid + k] - x` (without `abs()`, which handles `x` being to the left, inside, or to the right of both elements simultaneously!).
- If `x - arr[mid] > arr[mid + k] - x`, shifting right strictly improves closeness, so `low = mid + 1`.
- Otherwise (`<=`), `mid` is at least as good (and breaks ties in favor of the smaller left element), so `high = mid`.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> findClosestElements(vector<int>& arr, int k, int x) {
        int low = 0;
        int high = static_cast<int>(arr.size()) - k;

        while (low < high) {
            int mid = low + (high - low) / 2;

            // Compare distance from x to left edge arr[mid] vs candidate right edge arr[mid + k]
            if (x - arr[mid] > arr[mid + k] - x) {
                low = mid + 1;
            } else {
                high = mid;
            }
        }

        return vector<int>(arr.begin() + low, arr.begin() + low + k);
    }
};
```

### 3. Detailed Dry Run

**Input:** `arr = {1, 2, 3, 4, 5}`, `k = 4, x = 3` (`n = 5`, search range `[0, 1]`)

- **Step 1:** `low = 0, high = 1` $\rightarrow$ `mid = 0`.
  - `x - arr[0] = 3 - 1 = 2`
  - `arr[4] - x = 5 - 3 = 2`
  - `2 > 2` is `false` (tie favors smaller element `arr[0]`) $\rightarrow$ `high = 0`.
- **Termination:** `low == high == 0` $\rightarrow$ return `arr[0..3] = {1, 2, 3, 4}`.

### 4. Why This Works

Why does signed comparison `x - arr[mid] > arr[mid + k] - x` work even when `x < arr[mid]` or `x > arr[mid + k]`?
- If `x < arr[mid] <= arr[mid + k]`, `x - arr[mid]` is negative while `arr[mid + k] - x` is positive, so `>` is `false` and `high = mid` correctly shifts left.
- If `arr[mid] <= arr[mid + k] < x`, `x - arr[mid]` is larger than `arr[mid + k] - x` (which is negative), so `>` is `true` and `low = mid + 1` correctly shifts right.

### 5. Important Edge Cases

- **`k == arr.size()`:** `low = 0, high = 0`, loop skips and returns the entire array.
- **All duplicate elements:** `arr = {2, 2, 2, 2}, k = 2, x = 2` $\rightarrow$ `0 > 0` is `false`, returns `{2, 2}` from index `0`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(\log(n - k) + k)$ | $O(\log(n - k))$ to locate `low`, plus $O(k)$ to copy the result slice. |
| **Space** | $O(1)$ | Auxiliary space excluding the returned `k`-element vector. |

&gt; **Interview Pattern:** Binary Search on Fixed-Window Start Index. When selecting the optimal contiguous `k`-window in a sorted array, binary search `low` in `[0, n - k]` by comparing the outgoing left element `arr[mid]` against the incoming right element `arr[mid + k]`.
