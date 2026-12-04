---
title: Two Sum
order: 1
subsection: Hash Maps and Sets
difficulty: Easy
leetcode: https://leetcode.com/problems/two-sum/
tags: [dsa, cpp, hashing, hash-map, array]
---

# LeetCode 1 — Two Sum

**LeetCode:** [Two Sum](https://leetcode.com/problems/two-sum/)

## Problem

Given an array of integers `nums` and an integer `target`, return the 0-based indices of the two numbers such that they add up to `target`. You may assume that each input has **exactly one solution**, and you may not use the same element twice.

**Example:**
```text
Input:  nums = {2, 7, 11, 15}, target = 9
Output: {0, 1}
Explanation: nums[0] + nums[1] == 2 + 7 == 9.
```

---

## Optimal Approach: Single-Pass Complement Hash Map

### 1. Core Intuition

Checking every pair `(i, j)` takes $O(n^2)$ time. Instead, as we scan `nums` from left to right at index `i`, we already know the exact partner value needed to reach `target`:
$$\text{complement} = \text{target} - nums[i]$$

Maintain an `unordered_map<int, int> seen` mapping each previously visited value `nums[j]` (`j < i`) to its index `j`:
1. Query `seen.find(complement)` in $O(1)$ average time **before** inserting `nums[i]` (preventing an element from pairing with itself).
2. If found, immediately return `{it->second, i}`.
3. Otherwise, record `seen[nums[i]] = i` and continue.

### 2. Optimal C++ Solution

```cpp
#include <unordered_map>
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        unordered_map<int, int> seen;
        seen.reserve(nums.size());

        for (int i = 0; i < static_cast<int>(nums.size()); ++i) {
            int complement = target - nums[i];
            auto it = seen.find(complement);
            if (it != seen.end()) {
                return {it->second, i};
            }
            seen[nums[i]] = i;
        }

        return {};
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {2, 7, 11, 15}`, `target = 9`  
**Initially:** `seen = {}`

- **`i = 0` (`nums[0] = 2`):** `complement = 9 - 2 = 7` (not in `seen`) $\rightarrow$ `seen = {2: 0}`.
- **`i = 1` (`nums[1] = 7`):** `complement = 9 - 7 = 2` (found at index `0`!) $\rightarrow$ immediately return `{0, 1}`.

### 4. Why This Works

Any valid pair `(j, i)` with `j < i` is guaranteed to be discovered when the scan reaches the right index `i`, because `nums[j]` was already stored in `seen` during step `j`.

### 5. Important Edge Cases

- **Duplicate values forming the target:** `nums = {3, 3}, target = 6` $\rightarrow$ `i = 0` inserts `seen[3] = 0`; `i = 1` queries `complement = 3` *before* overwriting `seen[3]` and returns `{0, 1}`.
- **Negative numbers & zero:** `nums = {-3, 4, 3, 90}, target = 0` $\rightarrow$ `-3` and `3` match cleanly in `seen`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single pass over `nums` with $O(1)$ average hash map lookup/insert per element. |
| **Space** | $O(n)$ | Stores up to `n - 1` value-to-index entries in `seen`. |

> **Interview Pattern:** Single-Pass Complement Lookup. Always query `seen.find(target - x)` **before** inserting `x` so `x` never pairs with itself when `2 * x == target`.
