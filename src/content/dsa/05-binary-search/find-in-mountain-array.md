---
title: Find in Mountain Array
order: 27
subsection: Binary Search
difficulty: Hard
leetcode: https://leetcode.com/problems/find-in-mountain-array/
tags: [dsa, cpp, binary-search, mountain-array, interactive]
---

# LeetCode 1095 — Find in Mountain Array

**LeetCode:** [Find in Mountain Array](https://leetcode.com/problems/find-in-mountain-array/)

## Problem

Given an interactive mountain array `mountainArr` (accessible only via `mountainArr.get(index)` and `mountainArr.length()`), return the **minimum index** such that `mountainArr.get(index) == target`, or `-1` if `target` does not exist. You may make **at most 100 calls** to `mountainArr.get()`.

**Example:**
```text
Input:  mountainArr = {1, 2, 3, 4, 5, 3, 1}, target = 3
Output: 2
Explanation: 3 appears at index 2 (ascending side) and index 5 (descending side); return the smallest index 2.
```

---

## Optimal Approach: Triple Binary Search (Peak $\rightarrow$ Ascending Left $\rightarrow$ Descending Right)

### 1. Core Intuition

A mountain array consists of two monotonic halves joined at a single `peak`:
1. **Find `peak` ($O(\log n)$):** Binary search on `[1, n - 2]` comparing `get(mid) < get(mid + 1)`.
2. **Search ascending left `[0, peak]` ($O(\log n)$):** Standard ascending binary search. If found, return immediately because any index here is strictly smaller than any index on the right slope.
3. **Search descending right `[peak + 1, n - 1]` ($O(\log n)$):** Reversed-comparator binary search (`if (val > target) low = mid + 1; else high = mid - 1;`).

Total `get()` calls $\le 4 \log_2(10000) \approx 56 &lt; 100$.

### 2. Optimal C++ Solution

```cpp
class MountainArray {
public:
    int get(int index);
    int length();
};

class Solution {
    int findPeak(MountainArray& arr, int n) {
        int low = 1;
        int high = n - 2;
        while (low < high) {
            int mid = low + (high - low) / 2;
            if (arr.get(mid) < arr.get(mid + 1)) {
                low = mid + 1;
            } else {
                high = mid;
            }
        }
        return low;
    }

    int binarySearch(MountainArray& arr, int low, int high, int target, bool ascending) {
        while (low <= high) {
            int mid = low + (high - low) / 2;
            int val = arr.get(mid);

            if (val == target) return mid;

            if (ascending) {
                if (val < target) low = mid + 1;
                else high = mid - 1;
            } else {
                if (val > target) low = mid + 1;
                else high = mid - 1;
            }
        }
        return -1;
    }

public:
    int findInMountainArray(int target, MountainArray& mountainArr) {
        int n = mountainArr.length();
        int peak = findPeak(mountainArr, n);

        // 1. Search strictly ascending left slope first for minimum index
        int leftIdx = binarySearch(mountainArr, 0, peak, target, true);
        if (leftIdx != -1) return leftIdx;

        // 2. Fallback to strictly descending right slope
        return binarySearch(mountainArr, peak + 1, n - 1, target, false);
    }
};
```

### 3. Detailed Dry Run

**Input:** `mountainArr = {1, 2, 3, 4, 5, 3, 1}`, `target = 3` (`n = 7`)

1. **`findPeak`:** Converges to `peak = 4` (`value = 5`).
2. **`binarySearch(0, 4, target = 3, ascending = true)`:**
   - `mid = 2` $\rightarrow$ `get(2) = 3 == target` $\rightarrow$ immediately return `2` (never needs to search the right slope).

### 4. Why This Works

Searching `[0, peak]` before `[peak + 1, n - 1]` guarantees we always return the leftmost occurrence whenever `target` appears on both slopes.

### 5. Important Edge Cases

- **Target is the peak itself:** Found in the first binary search on `[0, peak]` at `mid = peak`.
- **Target larger than peak:** Both binary searches miss and return `-1`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(\log n)$ | Three sequential $O(\log n)$ binary searches ($\le 60$ oracle calls for $n \le 10^4$). |
| **Space** | $O(1)$ | Constant scalar pointers. |

&gt; **Interview Pattern:** Bitonic / Unimodal Decomposition. Split any unimodal array at its extremum into two strictly monotonic halves and apply standard + reversed binary search.
