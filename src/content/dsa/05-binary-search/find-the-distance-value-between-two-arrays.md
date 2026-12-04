---
title: Find the Distance Value Between Two Arrays
order: 29
subsection: Binary Search
difficulty: Easy
leetcode: https://leetcode.com/problems/find-the-distance-value-between-two-arrays/
tags: [dsa, cpp, binary-search, lower-bound, sorting]
---

# LeetCode 1385 — Find the Distance Value Between Two Arrays

**LeetCode:** [Find the Distance Value Between Two Arrays](https://leetcode.com/problems/find-the-distance-value-between-two-arrays/)

## Problem

Given two integer arrays `arr1` and `arr2`, and an integer `d`, return the **distance value** between the two arrays—defined as the number of elements `arr1[i]` such that there is **no element `arr2[j]`** satisfying `|arr1[i] - arr2[j]| <= d`.

**Example:**
```text
Input:  arr1 = {4, 5, 8}, arr2 = {10, 9, 1, 8}, d = 2
Output: 2
Explanation:
- arr1[0] = 4: forbidden range [2, 6] has no element in arr2 -> valid (+1).
- arr1[1] = 5: forbidden range [3, 7] has no element in arr2 -> valid (+1).
- arr1[2] = 8: forbidden range [6, 10] contains 8, 9, 10 -> invalid.
```

---

## Optimal Approach: Sort `arr2` + `std::lower_bound` Range Exclusion Check

### 1. Core Intuition

The condition $|x - y| \le d$ is algebraically equivalent to:
$$x - d \le y \le x + d$$

After sorting `arr2`, we only need to check whether **any** element of `arr2` lies inside the closed interval `[x - d, x + d]`:
1. Find the first element in `arr2` greater than or equal to `x - d` using `it = lower_bound(arr2.begin(), arr2.end(), x - d)`.
2. An element lies inside `[x - d, x + d]` **if and only if** `it != arr2.end() && *it <= x + d`.
3. If that condition is `false`, no element of `arr2` is within distance `d` of `x`—increment `distanceValue`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int findTheDistanceValue(vector<int>& arr1, vector<int>& arr2, int d) {
        sort(arr2.begin(), arr2.end());
        int distanceValue = 0;

        for (int x : arr1) {
            auto it = lower_bound(arr2.begin(), arr2.end(), x - d);
            // Valid iff no element in arr2 falls inside [x - d, x + d]
            if (it == arr2.end() || *it > x + d) {
                ++distanceValue;
            }
        }

        return distanceValue;
    }
};
```

### 3. Detailed Dry Run

**Input:** `arr1 = {4, 5, 8}`, `arr2 = {10, 9, 1, 8}`, `d = 2`  
**Sorted `arr2`:** `{1, 8, 9, 10}`

- **`x = 4` (forbidden `[2, 6]`):** `lower_bound(2)` points to `8 > 6` $\rightarrow$ valid (`distanceValue = 1`).
- **`x = 5` (forbidden `[3, 7]`):** `lower_bound(3)` points to `8 > 7` $\rightarrow$ valid (`distanceValue = 2`).
- **`x = 8` (forbidden `[6, 10]`):** `lower_bound(6)` points to `8 <= 10` $\rightarrow$ invalid (`distanceValue = 2`).

**Final Output:** `2`

### 4. Why This Works

Because `arr2` is sorted, `*it` is the smallest element in `arr2` that is $\ge x - d$. If even this smallest candidate exceeds `x + d`, then every element in `arr2` lies outside `[x - d, x + d]`.

### 5. Important Edge Cases

- **All elements of `arr2` smaller than `x - d`:** `lower_bound` returns `arr2.end()`, handled safely by `it == arr2.end()`.
- **`d == 0`:** Checks exact absence of `x` in `arr2`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O((n + m) \log m)$ | $O(m \log m)$ to sort `arr2`, plus $n$ binary searches of $O(\log m)$ each. |
| **Space** | $O(1)$ | Auxiliary space excluding `std::sort` stack frame. |

&gt; **Interview Pattern:** Range-Emptiness Query via `lower_bound`. To test whether a sorted array contains *any* value inside `[L, R]`, check `it = lower_bound(L)` and verify `it != end && *it <= R`.
