---
title: Find All Duplicates in an Array
order: 47
subsection: In-Place Hashing and Index Placement
difficulty: Medium
leetcode: https://leetcode.com/problems/find-all-duplicates-in-an-array/
tags: [dsa, cpp, hashing, in-place-hashing, array]
---

# LeetCode 442 — Find All Duplicates in an Array

**LeetCode:** [Find All Duplicates in an Array](https://leetcode.com/problems/find-all-duplicates-in-an-array/)

## Problem

Given an integer array `nums` of length `n` where all integers are in `[1, n]` and each integer appears **at most twice**, return an array of all integers that appear **twice** in $O(n)$ time and $O(1)$ auxiliary space.

**Example:**
```text
Input:  nums = {4, 3, 2, 7, 8, 2, 3, 1}
Output: {2, 3}
Explanation: When visiting the second occurrence of 2 and 3, nums[val - 1] is already negative.
```

---

## Optimal Approach: Single-Pass In-Place Sign Collision Check

### 1. Core Intuition

Walk through `nums` once:
- Let `val = abs(nums[i])` and `idx = val - 1`.
- If `nums[idx] < 0`, we have already seen `val` once before—record `val` in `duplicates`.
- Otherwise, mark `val` as seen by negating `nums[idx] = -nums[idx]`.

### 2. Optimal C++ Solution

```cpp
#include <cstdlib>
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> findDuplicates(vector<int>& nums) {
        vector<int> duplicates;

        for (int x : nums) {
            int val = abs(x);
            int idx = val - 1;

            if (nums[idx] < 0) {
                duplicates.push_back(val);
            } else {
                nums[idx] = -nums[idx];
            }
        }

        return duplicates;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {4, 3, 2, 7, 8, 2, 3, 1}`

- `4` $\rightarrow$ `nums[3] = -7`
- `3` $\rightarrow$ `nums[2] = -2`
- `-2` (`val = 2`) $\rightarrow$ `nums[1] = -3`
- `-7` (`val = 7`) $\rightarrow$ `nums[6] = -3`
- `8` $\rightarrow$ `nums[7] = -1`
- `2` $\rightarrow$ `nums[1] == -3 < 0` $\rightarrow$ push `2`!
- `-3` (`val = 3`) $\rightarrow$ `nums[2] == -2 < 0` $\rightarrow$ push `3`!
- `-1` (`val = 1`) $\rightarrow$ `nums[0] = -4`

**Final Output:** `{2, 3}`

### 4. Why This Works

Because each number appears at most twice, `nums[val - 1]` is negative **if and only if** the current element is the second occurrence of `val`.

### 5. Important Edge Cases

- **No duplicates (`{1, 2, 3}`):** Returns `{}`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass over `nums`. |
| **Space** | $O(1)$ | Auxiliary space excluding output `duplicates`. |

> **Interview Pattern:** Sign-Flip Duplicate Detection (`if (nums[abs(x) - 1] < 0)`). Detects exact second occurrences in `[1..n]` in a single pass with zero extra memory.
