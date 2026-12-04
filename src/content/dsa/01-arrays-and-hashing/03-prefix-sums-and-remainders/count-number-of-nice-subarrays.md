---
title: Count Number of Nice Subarrays
order: 20
subsection: Prefix Sums and Remainders
difficulty: Medium
leetcode: https://leetcode.com/problems/count-number-of-nice-subarrays/
tags: [dsa, cpp, hashing, prefix-sum, array]
---

# LeetCode 1248 — Count Number of Nice Subarrays

**LeetCode:** [Count Number of Nice Subarrays](https://leetcode.com/problems/count-number-of-nice-subarrays/)

## Problem

Given an array of integers `nums` and an integer `k`, a continuous subarray is called **nice** if there are `k` odd numbers in it. Return the number of **nice** subarrays.

**Example:**
```text
Input:  nums = {1, 1, 2, 1, 1}, k = 3
Output: 2
Explanation: The two subarrays with 3 odd numbers are {1, 1, 2, 1} and {1, 2, 1, 1}.
```

---

## Optimal Approach: Odd-Count Prefix Array (`vector<int> oddFreq`)

### 1. Core Intuition

Replace every odd number with `1` and every even number with `0` via `nums[i] & 1`. Now the problem reduces directly to **Subarray Sum Equals K** on a binary array where the running prefix sum `oddPrefix` is bounded by `[0, n]`:
- Allocate `vector<int> oddFreq(n + 1, 0)` seeded with `oddFreq[0] = 1`.
- For each element `x`, add `x & 1` to `oddPrefix`.
- Whenever `oddPrefix >= k`, add `oddFreq[oddPrefix - k]` to `count`, then increment `++oddFreq[oddPrefix]`.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int numberOfSubarrays(vector<int>& nums, int k) {
        int n = static_cast<int>(nums.size());
        vector<int> oddFreq(n + 1, 0);
        oddFreq[0] = 1;

        int oddPrefix = 0;
        int count = 0;

        for (int x : nums) {
            oddPrefix += (x & 1);
            if (oddPrefix >= k) {
                count += oddFreq[oddPrefix - k];
            }
            ++oddFreq[oddPrefix];
        }

        return count;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 1, 2, 1, 1}`, `k = 3` (`n = 5`)  
**Initially:** `oddFreq = {1, 0, 0, 0, 0, 0}`, `oddPrefix = 0`, `count = 0`

- **`x = 1`:** `oddPrefix = 1 < 3`, `oddFreq[1] = 1`.
- **`x = 1`:** `oddPrefix = 2 < 3`, `oddFreq[2] = 1`.
- **`x = 2`:** `oddPrefix = 2 < 3`, `oddFreq[2] = 2`.
- **`x = 1`:** `oddPrefix = 3 >= 3` $\rightarrow$ `count += oddFreq[0] = 1`, `oddFreq[3] = 1`.
- **`x = 1`:** `oddPrefix = 4 >= 3` $\rightarrow$ `count += oddFreq[1] = 2`, `oddFreq[4] = 1`.

**Final Output:** `2`

### 4. Why This Works

Mapping elements by predicate (`x & 1`) turns property-counting into prefix-sum difference counting (`oddPrefix - k`) in a single pass with zero hash collisions.

### 5. Important Edge Cases

- **Fewer than `k` odd numbers in entire array:** `oddPrefix >= k` never triggers, cleanly returning `0`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass over `nums` with $O(1)$ vector lookups. |
| **Space** | $O(n)$ | Flat prefix-frequency vector of size `n + 1` (or $O(1)$ via two-pass sliding window). |

> **Interview Pattern:** Predicate-to-Binary Prefix Counting. Map `predicate(x) ? 1 : 0` and index a flat `vector<int>(n + 1)` by the running prefix sum.
