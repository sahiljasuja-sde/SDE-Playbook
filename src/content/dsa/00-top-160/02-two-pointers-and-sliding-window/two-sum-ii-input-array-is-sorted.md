---
title: Two Sum II - Input Array Is Sorted
order: 14
subsection: "Two Pointers & Sliding Window"
difficulty: Medium
leetcode: https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/
tags: [dsa, cpp, faang-160, two-pointers, arrays]
---

# LeetCode 167 — Two Sum II - Input Array Is Sorted

**LeetCode:** [Two Sum II - Input Array Is Sorted](https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/)

## Problem

Given a **1-indexed** array of integers `numbers` that is already sorted in non-decreasing order, find two numbers such that they add up to a specific `target` number. Return the 1-based indices `{index1, index2}` using **$O(1)$ extra space**.

**Example:**
```text
Input:  numbers = {2, 7, 11, 15}, target = 9
Output: {1, 2}
Explanation: numbers[0] + numbers[1] = 2 + 7 = 9, so 1-indexed {1, 2} is returned.
```

---

## Optimal Approach: Opposite-End Converging Pointers

### 1. Core Intuition

Sorted order guarantees monotonic directional feedback from the extreme pair `(numbers[l], numbers[r])`:
1. Start with `l = 0` (smallest value) and `r = n - 1` (largest value).
2. Compute `sum = numbers[l] + numbers[r]`:
   - If `sum == target`, return `{l + 1, r + 1}`.
   - If `sum < target`, `numbers[l]` paired with *any* index `<= r` is still `< target`, so eliminate `l` (`++l`).
   - If `sum > target`, `numbers[r]` paired with *any* index `>= l` is still `> target`, so eliminate `r` (`--r`).

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> twoSum(vector<int>& numbers, int target) {
        int l = 0;
        int r = static_cast<int>(numbers.size()) - 1;

        while (l < r) {
            int sum = numbers[l] + numbers[r];
            if (sum == target) {
                return {l + 1, r + 1};
            }
            if (sum < target) {
                ++l;
            } else {
                --r;
            }
        }

        return {};
    }
};
```

### 3. Detailed Dry Run

**Input:** `numbers = {2, 7, 11, 15}`, `target = 9`

- `l = 0, r = 3`: `2 + 15 = 17 > 9` $\rightarrow$ `--r` (`r = 2`).
- `l = 0, r = 2`: `2 + 11 = 13 > 9` $\rightarrow$ `--r` (`r = 1`).
- `l = 0, r = 1`: `2 + 7 = 9 == 9` $\rightarrow$ returns `{1, 2}`.

**Final Output:** `{1, 2}`

### 4. Why This Works

Every step rules out an entire row or column of the $n \times n$ pairwise sum matrix in $O(1)$ work, reducing an $O(n^2)$ search space to at most $n - 1$ steps without hash map memory.

### 5. Important Edge Cases & Follow-Ups

- **Negative values (`numbers = {-1, 0}`, `target = -1`):** Monotonicity holds identically across negative integers, returning `{1, 2}`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Either `l` increments or `r` decrements on each iteration until they meet. |
| **Space** | $O(1)$ | Uses only two integer indices. |

> **Interview Pattern:** Sorted Opposite-End Search-Space Pruning (`sum < target ? ++l : --r`). Core building block for 3Sum, 4Sum, and k-Sum reductions.
