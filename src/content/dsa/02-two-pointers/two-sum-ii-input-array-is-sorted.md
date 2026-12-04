---
title: Two Sum II - Input Array Is Sorted
order: 1
subsection: Two Pointers
difficulty: Easy
tags: [dsa, cpp, two-pointers, array]
---

# LeetCode 167 — Two Sum II - Input Array Is Sorted

**LeetCode:** [#167 Two Sum II - Input Array Is Sorted](https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/) · Easy

## Problem

Given a **1-indexed** array of integers `numbers` sorted in non-decreasing order, find two distinct elements such that they add up to a specific `target` number. Return the indices of the two numbers, `index1` and `index2`, added by one as an integer array `{index1, index2}` of length 2.

Your solution must use only $O(1)$ extra space.

**Example:**
```text
Input:  numbers = {2, 7, 11, 15}, target = 9
Output: {1, 2}
Explanation: The sum of 2 and 7 is 9. Therefore, index1 = 1, index2 = 2.
```

---

## Optimal Approach: Converging Two Pointers

### 1. Core Intuition

Unlike unsorted Two Sum (where a hash map is needed for $O(1)$ lookup), `numbers` is already sorted in non-decreasing order:
$$numbers[0] \le numbers[1] \le \dots \le numbers[n - 1]$$

Place one pointer at the smallest element (`left = 0`) and one at the largest element (`right = n - 1`), and inspect:
$$sum = numbers[left] + numbers[right]$$

- If $sum == target$, we have found the unique answer `{left + 1, right + 1}`.
- If $sum &lt; target$, the sum is too small. Since `right` is already at the largest available value, `numbers[left]` paired with *any* index $\le right$ will still be $&lt; target$. Thus, we eliminate `left` by doing `left++`.
- If $sum &gt; target$, the sum is too large. Since `left` is already at the smallest available value, `numbers[right]` paired with *any* index $\ge left$ will still be $&gt; target$. Thus, we eliminate `right` by doing `right--`.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> twoSum(vector<int>& numbers, int target) {
        int left = 0;
        int right = static_cast<int>(numbers.size()) - 1;

        while (left < right) {
            int sum = numbers[left] + numbers[right];

            if (sum == target) {
                // Convert 0-based indices to 1-based indices
                return {left + 1, right + 1};
            } else if (sum < target) {
                ++left;   // Need a larger sum
            } else {
                --right;  // Need a smaller sum
            }
        }

        return {};
    }
};
```

### 3. Detailed Dry Run

**Input:** `numbers = {2, 7, 11, 15}`, `target = 9`  
**Initially:** `left = 0`, `right = 3`

- **Iteration 1:** `left = 0 (2)`, `right = 3 (15)`
  - `sum = 2 + 15 = 17`
  - Since `17 > 9`, decrement `right` $\rightarrow$ `right = 2`.
- **Iteration 2:** `left = 0 (2)`, `right = 2 (11)`
  - `sum = 2 + 11 = 13`
  - Since `13 > 9`, decrement `right` $\rightarrow$ `right = 1`.
- **Iteration 3:** `left = 0 (2)`, `right = 1 (7)`
  - `sum = 2 + 7 = 9`
  - `sum == target` $\rightarrow$ immediately return `{0 + 1, 1 + 1}` = `{1, 2}`.

### 4. Why This Works

Think of the search space as an $n \times n$ matrix of sums $M[i][j] = numbers[i] + numbers[j]$ where rows and columns are sorted. Starting at the top-right corner $(0, n - 1)$:
1. Moving down (`left++`) strictly increases the sum.
2. Moving left (`right--`) strictly decreases the sum.
3. Each step eliminates an entire row or column of candidate pairs in $O(1)$ time without ever missing the target cell.

### 5. Important Edge Cases

- **Negative numbers:** `numbers = {-10, -3, 0, 4, 9}`, `target = -6` $\rightarrow$ `-10 + 9 = -1 > -6` moves `right` inward cleanly until `-10 + 4 = -6` returns `{1, 4}`.
- **Duplicate values forming target:** `numbers = {3, 3}`, `target = 6` $\rightarrow$ `left = 0, right = 1` gives `3 + 3 = 6` and returns `{1, 2}` without reusing the same index (`left < right` prevents `left == right`).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | `left` and `right` move monotonically toward each other, visiting at most $n$ elements total. |
| **Space** | $O(1)$ | Only two integer pointers (`left` and `right`) are allocated. |

&gt; **Interview Pattern:** Converging Two Pointers on Sorted Arrays. Whenever an input array is sorted and you need a pair matching a sum/difference constraint, start pointers at opposite ends instead of allocating a hash map.
