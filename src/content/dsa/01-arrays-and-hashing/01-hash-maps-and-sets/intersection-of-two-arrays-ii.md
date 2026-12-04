---
title: Intersection of Two Arrays II
order: 31
subsection: Hash Maps and Sets
difficulty: Easy
leetcode: https://leetcode.com/problems/intersection-of-two-arrays-ii/
tags: [dsa, cpp, hashing, hash-map, array]
---

# LeetCode 350 — Intersection of Two Arrays II

**LeetCode:** [Intersection of Two Arrays II](https://leetcode.com/problems/intersection-of-two-arrays-ii/)

## Problem

Given two integer arrays `nums1` and `nums2`, return an array of their **multiset intersection**. Each element in the result must appear as many times as it shows in **both** arrays, and you may return the result in any order.

**Example:**
```text
Input:  nums1 = {1, 2, 2, 1}, nums2 = {2, 2}
Output: {2, 2}
Explanation: 2 appears twice in both arrays.
```

---

## Optimal Approach: Smaller-Array Frequency Hash Map

### 1. Core Intuition

Unlike unique set intersection, multiplicities matter (`min(count1[x], count2[x])`):
1. Build `unordered_map<int, int> freq` over the smaller array (`nums1`) to keep space at $O(\min(n, m))$.
2. Stream through `nums2`; whenever `x` exists in `freq` with `freq[x] > 0`, decrement `freq[x]` and append `x` to `res`.

### 2. Optimal C++ Solution

```cpp
#include <unordered_map>
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> intersect(vector<int>& nums1, vector<int>& nums2) {
        if (nums1.size() > nums2.size()) {
            return intersect(nums2, nums1);
        }

        unordered_map<int, int> freq;
        freq.reserve(nums1.size());
        for (int x : nums1) {
            ++freq[x];
        }

        vector<int> res;
        for (int x : nums2) {
            auto it = freq.find(x);
            if (it != freq.end() && it->second > 0) {
                --it->second;
                res.push_back(x);
            }
        }

        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums1 = {4, 9, 5}`, `nums2 = {9, 4, 9, 8, 4}`  
**`freq` (`nums1`):** `{4: 1, 9: 1, 5: 1}`

- `x = 9`: `freq[9] = 1 > 0` $\rightarrow$ `freq[9] = 0`, `res = {9}`.
- `x = 4`: `freq[4] = 1 > 0` $\rightarrow$ `freq[4] = 0`, `res = {9, 4}`.
- `x = 9`: `freq[9] == 0` $\rightarrow$ skip.
- `x = 8`: not found $\rightarrow$ skip.
- `x = 4`: `freq[4] == 0` $\rightarrow$ skip.

**Final Output:** `{9, 4}`

### 4. Why This Works

Each occurrence of `x` in `nums2` consumes at most one available credit from `freq[x]`, yielding exactly $\min(\text{count}_1(x), \text{count}_2(x))$ copies in `res`.

### 5. Important Edge Cases

- **Follow-up — Sorted arrays:** Use two pointers `i = 0, j = 0` in $O(n + m)$ time and $O(1)$ extra space.
- **Follow-up — `nums2` stored on disk:** Build `freq` on `nums1` in RAM and stream `nums2` in chunks.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n + m)$ | Single pass over each array with $O(1)$ average hash map operations. |
| **Space** | $O(\min(n, m))$ | Frequency map holds counts for the smaller array only. |

> **Interview Pattern:** Multiset Intersection via Credit Consumption. Count frequencies on the smaller collection and decrement credits while streaming the larger collection.
