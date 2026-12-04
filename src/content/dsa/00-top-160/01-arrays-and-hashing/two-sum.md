---
title: Two Sum
order: 1
subsection: "Arrays & Hashing"
difficulty: Easy
leetcode: https://leetcode.com/problems/two-sum/
tags: [dsa, cpp, faang-160, arrays, hash-map]
---

# LeetCode 1 — Two Sum

**LeetCode:** [Two Sum](https://leetcode.com/problems/two-sum/)

## Problem

Given an array of integers `nums` and an integer `target`, return the indices of the two numbers such that they add up to `target`. Each input has **exactly one** valid solution, and you may not use the same element twice.

**Example:**
```text
Input:  nums = {2, 7, 11, 15}, target = 9
Output: {0, 1}
Explanation: nums[0] + nums[1] == 2 + 7 == 9.
```

---

## Optimal Approach: Single-Pass Complement Hash Map

### 1. Core Intuition

Instead of checking every pair $(i, j)$ in $O(n^2)$ time, maintain a hash map `seen[value] = index` of elements visited so far:
1. At index `i`, compute `int complement = target - nums[i]`.
2. If `complement` already exists in `seen`, return `{seen[complement], i}` immediately.
3. Otherwise record `seen[nums[i]] = i` and continue.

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
            if (auto it = seen.find(complement); it != seen.end()) {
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

- `i = 0` (`nums[0] = 2`): `complement = 7` not in `seen` $\rightarrow$ `seen[2] = 0`.
- `i = 1` (`nums[1] = 7`): `complement = 2` found in `seen` at index `0` $\rightarrow$ returns `{0, 1}`.

**Final Output:** `{0, 1}`

### 4. Why This Works

Querying `seen` **before** inserting `nums[i]` ensures an element never pairs with itself while trading $O(n)$ space for $O(1)$ average complement lookups.

### 5. Important Edge Cases & Follow-Ups

- **Duplicate values (`nums = {3, 3}`, `target = 6`):** At `i = 0`, `seen[3] = 0`; at `i = 1`, `complement = 3` matches index `0` before `seen[3]` is overwritten.
- **Follow-up — Sorted input array (LC 167):** Use converging two pointers (`l = 0, r = n - 1`) in $O(n)$ time and $O(1)$ space.
- **Follow-up — Return all index pairs:** Map each value to `vector<int>` of indices rather than a single index.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ average | Single linear scan with $O(1)$ average hash map lookup/insert per element. |
| **Space** | $O(n)$ | Hash map stores up to $n - 1$ elements in the worst case. |

> **Interview Pattern:** Single-Pass Complement Hash Lookup (`target - nums[i]`). Always check the map before inserting the current index to prevent self-pairing.
