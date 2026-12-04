---
title: Binary Subarrays With Sum
order: 18
subsection: Prefix Sums and Remainders
difficulty: Medium
leetcode: https://leetcode.com/problems/binary-subarrays-with-sum/
tags: [dsa, cpp, hashing, prefix-sum, array]
---

# LeetCode 930 — Binary Subarrays With Sum

**LeetCode:** [Binary Subarrays With Sum](https://leetcode.com/problems/binary-subarrays-with-sum/)

## Problem

Given a binary array `nums` (`nums[i] \in \{0, 1\}`) and an integer `goal`, return the number of non-empty contiguous subarrays with a sum equal to `goal`.

**Example:**
```text
Input:  nums = {1, 0, 1, 0, 1}, goal = 2
Output: 4
Explanation: The 4 subarrays with sum 2 are {1,0,1} (0..2), {1,0,1,0} (0..3), {0,1,0,1} (1..4), and {1,0,1} (2..4).
```

---

## Optimal Approach: Prefix Sum Frequency Table (`vector<int> prefixFreq`)

### 1. Core Intuition

Because every element is `0` or `1`, the prefix sum `currSum` is bounded within `[0, n]`. Instead of an `unordered_map` with hashing overhead, allocate a flat `vector<int> prefixFreq(n + 1, 0)` seeded with `prefixFreq[0] = 1`:
- At each element `x`, update `currSum += x`.
- If `currSum >= goal`, add `prefixFreq[currSum - goal]` to `count`.
- Increment `++prefixFreq[currSum]`.

*(Note: This can also be solved in $O(1)$ space via Sliding Window `atMost(goal) - atMost(goal - 1)`.)*

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int numSubarraysWithSum(vector<int>& nums, int goal) {
        int n = static_cast<int>(nums.size());
        vector<int> prefixFreq(n + 1, 0);
        prefixFreq[0] = 1;

        int currSum = 0;
        int count = 0;

        for (int x : nums) {
            currSum += x;
            if (currSum >= goal) {
                count += prefixFreq[currSum - goal];
            }
            ++prefixFreq[currSum];
        }

        return count;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 0, 1, 0, 1}`, `goal = 2` (`n = 5`)  
**Initially:** `prefixFreq = {1, 0, 0, 0, 0, 0}`, `currSum = 0`, `count = 0`

- **`i = 0` (`1`):** `currSum = 1 < 2`, `prefixFreq[1] = 1`.
- **`i = 1` (`0`):** `currSum = 1 < 2`, `prefixFreq[1] = 2`.
- **`i = 2` (`1`):** `currSum = 2 >= 2` $\rightarrow$ `count += prefixFreq[0] = 1`, `prefixFreq[2] = 1`.
- **`i = 3` (`0`):** `currSum = 2 >= 2` $\rightarrow$ `count += prefixFreq[0] = 2`, `prefixFreq[2] = 2`.
- **`i = 4` (`1`):** `currSum = 3 >= 2` $\rightarrow$ `count += prefixFreq[1] = 4`, `prefixFreq[3] = 1`.

**Final Output:** `4`

### 4. Why This Works

Replacing `unordered_map` with `vector<int> prefixFreq(n + 1)` eliminates hash collisions and pointer chasing while applying the exact `P[i] - P[j] == goal` recurrence.

### 5. Important Edge Cases

- **`goal == 0`:** `currSum >= 0` always holds; querying `prefixFreq[currSum]` before incrementing counts contiguous runs of `0`s accurately.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear scan with direct array indexing. |
| **Space** | $O(n)$ | Flat vector of size `n + 1` (or $O(1)$ using two-pass sliding window). |

> **Interview Pattern:** Bounded-Range Prefix Array. When array values are non-negative and small (such as binary `0/1` arrays), replace `unordered_map` with a flat `vector<int>` indexed by prefix sum.
