---
title: Remove Duplicates from Sorted Array
order: 8
subsection: Two Pointers
difficulty: Easy
tags: [dsa, cpp, two-pointers, array]
---

# LeetCode 26 — Remove Duplicates from Sorted Array

**LeetCode:** [#26 Remove Duplicates from Sorted Array](https://leetcode.com/problems/remove-duplicates-from-sorted-array/) · Easy

## Problem

Given an integer array `nums` sorted in **non-decreasing order**, remove the duplicates **in-place** such that each unique element appears only once. The relative order of the elements should be kept the same. Return `k`, the number of unique elements in `nums`, with the first `k` slots of `nums` holding the unique elements.

**Example:**
```text
Input:  nums = {0, 0, 1, 1, 1, 2, 2, 3, 3, 4}
Output: 5, nums = {0, 1, 2, 3, 4, _, _, _, _, _}
Explanation: Your function should return k = 5, with the first five elements of nums being 0, 1, 2, 3, and 4.
```

---

## Optimal Approach: Same-Direction Read/Write Pointers (Slow &amp; Fast)

### 1. Core Intuition

Because `nums` is sorted, all duplicate copies of any value sit in a contiguous block. Maintain two indices moving left to right:
- `slow`: points to the last confirmed unique element written into the compacted prefix `nums[0..slow]`.
- `fast`: scans ahead through the array looking for the next distinct value.

Whenever `nums[fast] != nums[slow]`, we have encountered a new unique element, so we increment `slow` and copy `nums[fast]` into `nums[slow]`.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int removeDuplicates(vector<int>& nums) {
        if (nums.empty()) return 0;

        int slow = 0;  // Index of last placed unique element

        for (int fast = 1; fast < static_cast<int>(nums.size()); ++fast) {
            if (nums[fast] != nums[slow]) {
                ++slow;
                nums[slow] = nums[fast];
            }
        }

        return slow + 1;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {0, 0, 1, 1, 2}`  
**Initially:** `slow = 0` (`nums[0] = 0`)

- **`fast = 1` (`nums[1] = 0`):** `0 == nums[0] (0)` $\rightarrow$ duplicate, skip. `slow = 0`.
- **`fast = 2` (`nums[2] = 1`):** `1 != nums[0] (0)` $\rightarrow$ `slow = 1`, `nums[1] = 1`. Array: `{0, 1, 1, 1, 2}`.
- **`fast = 3` (`nums[3] = 1`):** `1 == nums[1] (1)` $\rightarrow$ duplicate, skip. `slow = 1`.
- **`fast = 4` (`nums[4] = 2`):** `2 != nums[1] (1)` $\rightarrow$ `slow = 2`, `nums[2] = 2`. Array: `{0, 1, 2, 1, 2}`.

**Final Output:** `slow + 1 = 3` (first 3 elements are `{0, 1, 2}`).

### 4. Why This Works

At the start of every iteration `fast`, the invariant `slow < fast` holds, and `nums[0..slow]` contains the exact deduplicated prefix of `nums[0..fast-1]`. Because `slow <= fast` always holds, writing to `nums[slow]` never overwrites an unread element at `fast`.

### 5. Important Edge Cases

- **All elements identical:** `nums = {5, 5, 5, 5}` $\rightarrow$ `slow` never increments; returns `1`.
- **Strictly increasing array:** `nums = {1, 2, 3}` $\rightarrow$ `slow` increments on every step; returns `3`.
- **Single element:** `nums = {9}` $\rightarrow$ loop doesn't run; returns `1`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | `fast` traverses the `n`-element array exactly once. |
| **Space** | $O(1)$ | Compaction happens in-place using two index variables. |

&gt; **Interview Pattern:** Same-Direction Read/Write Pointers. Use a `slow` write pointer and a `fast` read pointer whenever you need to filter or deduplicate an array in-place in $O(1)$ space.
