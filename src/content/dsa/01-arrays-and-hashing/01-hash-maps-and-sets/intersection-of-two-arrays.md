---
title: Intersection of Two Arrays
order: 30
subsection: Hash Maps and Sets
difficulty: Easy
leetcode: https://leetcode.com/problems/intersection-of-two-arrays/
tags: [dsa, cpp, hashing, hash-set, array]
---

# LeetCode 349 — Intersection of Two Arrays

**LeetCode:** [Intersection of Two Arrays](https://leetcode.com/problems/intersection-of-two-arrays/)

## Problem

Given two integer arrays `nums1` and `nums2`, return an array of their **set intersection**. Each element in the result must be **unique**, and you may return the result in any order.

**Example:**
```text
Input:  nums1 = {4, 9, 5}, nums2 = {9, 4, 9, 8, 4}
Output: {9, 4}
Explanation: 9 and 4 appear in both arrays; duplicates are included only once.
```

---

## Optimal Approach: Single-Lookup Erase-on-Match Hash Set

### 1. Core Intuition

1. Insert the smaller array (`nums1`) into an `unordered_set<int> unseen`.
2. Iterate through `nums2` and call `unseen.erase(x)`:
   - If `x` was present in `unseen`, `erase(x)` removes it and returns `1`—push `x` to `res`.
   - Any subsequent duplicates of `x` in `nums2` see `erase(x) == 0` and are automatically skipped without needing a second result set.

### 2. Optimal C++ Solution

```cpp
#include <unordered_set>
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> intersection(vector<int>& nums1, vector<int>& nums2) {
        if (nums1.size() > nums2.size()) {
            return intersection(nums2, nums1);
        }

        unordered_set<int> unseen(nums1.begin(), nums1.end());
        vector<int> res;

        for (int x : nums2) {
            if (unseen.erase(x)) {
                res.push_back(x);
            }
        }

        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums1 = {4, 9, 5}`, `nums2 = {9, 4, 9, 8, 4}`  
**`unseen`:** `{4, 9, 5}`

- `x = 9`: `unseen.erase(9) == 1` $\rightarrow$ `res = {9}`, `unseen = {4, 5}`.
- `x = 4`: `unseen.erase(4) == 1` $\rightarrow$ `res = {9, 4}`, `unseen = {5}`.
- `x = 9`: `unseen.erase(9) == 0` $\rightarrow$ skipped.
- `x = 8`: `unseen.erase(8) == 0` $\rightarrow$ skipped.
- `x = 4`: `unseen.erase(4) == 0` $\rightarrow$ skipped.

**Final Output:** `{9, 4}`

### 4. Why This Works

Swapping so `nums1` is always the smaller array minimizes hash table memory, and `unseen.erase(x)` combines membership testing and deduplication into a single hash lookup.

### 5. Important Edge Cases

- **Disjoint arrays (`{1, 2}` and `{3, 4}`):** Returns `{}`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n + m)$ | Linear construction of `unseen` plus linear scan over the larger array. |
| **Space** | $O(\min(n, m))$ | Hash set stores elements from the smaller input array only. |

> **Interview Pattern:** Destructive Hash Set Matching (`if (set.erase(x))`). Erasing matched keys on first hit eliminates the need for a secondary `visited` or `resultSet` container.
