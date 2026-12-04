---
title: Two Sum II - Input Array Is Sorted
order: 2
subsection: Hash Maps and Sets
difficulty: Medium
leetcode: https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/
tags: [dsa, cpp, hashing, two-pointers, array]
---

# LeetCode 167 — Two Sum II - Input Array Is Sorted

**LeetCode:** [Two Sum II - Input Array Is Sorted](https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/)

## Problem

Given a **1-indexed** array of integers `numbers` sorted in non-decreasing order, find two numbers such that they add up to a specific `target`. Return their 1-based indices `{index1, index2}` (`1 <= index1 < index2 <= numbers.size()`). Your solution must use only **$O(1)$ extra space**.

**Example:**
```text
Input:  numbers = {2, 7, 11, 15}, target = 9
Output: {1, 2}
Explanation: numbers[0] + numbers[1] = 2 + 7 = 9; 1-indexed positions are {1, 2}.
```

---

## Optimal Approach: Converging Two Pointers (Exploiting Sorted Order for $O(1)$ Space)

### 1. Core Intuition

While a complement hash map solves this in $O(n)$ time and $O(n)$ space, the problem explicitly requires **$O(1)$ auxiliary space**. Because `numbers` is sorted ascending, place `left = 0` at the smallest element and `right = n - 1` at the largest:
- If `sum == target`, return `{left + 1, right + 1}`.
- If `sum < target`, `numbers[left]` is too small even when paired with the largest remaining element—increment `++left`.
- If `sum > target`, `numbers[right]` is too large even when paired with the smallest remaining element—decrement `--right`.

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
                return {left + 1, right + 1};
            } else if (sum < target) {
                ++left;
            } else {
                --right;
            }
        }

        return {};
    }
};
```

### 3. Detailed Dry Run

**Input:** `numbers = {2, 7, 11, 15}`, `target = 9`

- **Step 1:** `left = 0, right = 3` $\rightarrow$ `sum = 2 + 15 = 17 > 9` $\rightarrow$ `--right` (`right = 2`).
- **Step 2:** `left = 0, right = 2` $\rightarrow$ `sum = 2 + 11 = 13 > 9` $\rightarrow$ `--right` (`right = 1`).
- **Step 3:** `left = 0, right = 1` $\rightarrow$ `sum = 2 + 7 = 9 == 9` $\rightarrow$ return `{1, 2}`.

### 4. Why This Works

Each step eliminates an entire row or column of the sorted pair-sum matrix in $O(1)$ time without allocating a hash table.

### 5. Important Edge Cases

- **1-based indexing:** Remember to add `+ 1` to both `left` and `right` in the returned vector.
- **Duplicate values forming target:** `numbers = {0, 0, 3, 4}, target = 0` $\rightarrow$ `right` shrinks down to `1`, returning `{1, 2}`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | `left` and `right` move monotonically inward, visiting at most `n` elements total. |
| **Space** | $O(1)$ | Only two integer index variables (`left`, `right`). |

> **Interview Pattern:** Sorted Two-Sum Tradeoff. Unsorted input $\rightarrow$ Hash Map ($O(n)$ time, $O(n)$ space); Sorted input $\rightarrow$ Converging Two Pointers ($O(n)$ time, $O(1)$ space).
