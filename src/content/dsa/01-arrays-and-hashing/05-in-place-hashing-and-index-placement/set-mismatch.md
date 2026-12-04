---
title: Set Mismatch
order: 48
subsection: In-Place Hashing and Index Placement
difficulty: Easy
leetcode: https://leetcode.com/problems/set-mismatch/
tags: [dsa, cpp, hashing, in-place-hashing, array]
---

# LeetCode 645 — Set Mismatch

**LeetCode:** [Set Mismatch](https://leetcode.com/problems/set-mismatch/)

## Problem

You have a set of integers originally containing all numbers from `1` to `n`. Due to an error, one number was duplicated and another number was lost. Given `nums`, return `{duplicate, missing}`.

**Example:**
```text
Input:  nums = {1, 2, 2, 4}
Output: {2, 3}
Explanation: 2 appears twice (nums[1] already negative on second hit) and index 2 stays positive (missing 3).
```

---

## Optimal Approach: Two-Pass In-Place Sign Marking

### 1. Core Intuition

Combine **Find All Duplicates** and **Find Disappeared Numbers**:
1. **Pass 1:** For each `x` in `nums`, let `val = abs(x)`. If `nums[val - 1] < 0`, set `duplicate = val`; else negate `nums[val - 1]`.
2. **Pass 2:** Scan `i = 0 .. n - 1`; the single index where `nums[i] > 0` gives `missing = i + 1`.

### 2. Optimal C++ Solution

```cpp
#include <cstdlib>
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> findErrorNums(vector<int>& nums) {
        int duplicate = -1;
        int missing = -1;

        for (int x : nums) {
            int val = abs(x);
            if (nums[val - 1] < 0) {
                duplicate = val;
            } else {
                nums[val - 1] = -nums[val - 1];
            }
        }

        for (int i = 0; i < static_cast<int>(nums.size()); ++i) {
            if (nums[i] > 0) {
                missing = i + 1;
                break;
            }
        }

        return {duplicate, missing};
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 2, 2, 4}`

- **Pass 1:**
  - `1` $\rightarrow$ `nums[0] = -1`
  - `2` $\rightarrow$ `nums[1] = -2`
  - `-2` (`val = 2`) $\rightarrow$ `nums[1] < 0` $\rightarrow$ `duplicate = 2`
  - `4` $\rightarrow$ `nums[3] = -4`
- **Pass 2:** `nums[2] = -2 < 0`? No, `nums` is `{-1, -2, 2, -4}`, so `nums[2] = 2 > 0` $\rightarrow$ `missing = 2 + 1 = 3`.

**Final Output:** `{2, 3}`

### 4. Why This Works

Exactly `n - 1` distinct numbers exist in `nums`, so `n - 1` indices become negative and the unique unvisited index `missing - 1` stays positive.

### 5. Important Edge Cases

- **Duplicate is `n` and missing is `1` (`{2, 2}`):** Pass 1 sets `duplicate = 2` and negates `nums[1]`; Pass 2 finds `nums[0] > 0` and sets `missing = 1`, returning `{2, 1}`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Two linear scans over `nums`. |
| **Space** | $O(1)$ | Uses the input array's sign bits directly. |

> **Interview Pattern:** Dual Sign-Bit Extraction. Pass 1 captures the index negated twice (`duplicate`); Pass 2 captures the index negated zero times (`missing`).
