---
title: Next Greater Element I
order: 39
subsection: "Stack, Queue & Monotonic"
difficulty: Easy
leetcode: https://leetcode.com/problems/next-greater-element-i/
tags: [dsa, cpp, faang-160, monotonic-stack, hash-map, arrays]
---

# LeetCode 496 — Next Greater Element I

**LeetCode:** [Next Greater Element I](https://leetcode.com/problems/next-greater-element-i/)

## Problem

`nums1` is a subset of `nums2`, where all integers in `nums1` and `nums2` are **unique**. For each element in `nums1`, find the **next greater element** to its right in `nums2` (or `-1` if none exists).

**Example:**
```text
Input:  nums1 = {4, 1, 2}, nums2 = {1, 3, 4, 2}
Output: {-1, 3, -1}
Explanation: In nums2, next greater of 4 is -1, of 1 is 3, and of 2 is -1.
```

---

## Optimal Approach: Offline Monotonic Stack Precomputation + Hash Map Lookup

### 1. Core Intuition

Decouple the problem into a single linear precomputation on `nums2` followed by $O(1)$ query lookups for `nums1`:
1. Scan `nums2` with a monotonic decreasing stack of values:
   - While `!st.empty() && val > st.top()`, record `nextGreater[st.top()] = val` and `st.pop()`.
   - Push `st.push(val)`.
2. For each query `x` in `nums1`, look up `nextGreater.count(x) ? nextGreater[x] : -1`.

### 2. Optimal C++ Solution

```cpp
#include <stack>
#include <unordered_map>
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> nextGreaterElement(vector<int>& nums1, vector<int>& nums2) {
        unordered_map<int, int> nextGreater;
        nextGreater.reserve(nums2.size());
        stack<int> st;

        for (int val : nums2) {
            while (!st.empty() && val > st.top()) {
                nextGreater[st.top()] = val;
                st.pop();
            }
            st.push(val);
        }

        vector<int> res;
        res.reserve(nums1.size());
        for (int q : nums1) {
            auto it = nextGreater.find(q);
            res.push_back(it != nextGreater.end() ? it->second : -1);
        }

        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums1 = {4, 1, 2}`, `nums2 = {1, 3, 4, 2}`

- `val = 1`: `st = [1]`
- `val = 3 > 1`: `nextGreater[1] = 3`, `st = [3]`
- `val = 4 > 3`: `nextGreater[3] = 4`, `st = [4]`
- `val = 2`: `st = [4, 2]`
- Answer `nums1`: `4 -> -1`, `1 -> 3`, `2 -> -1`.

**Final Output:** `{-1, 3, -1}`

### 4. Why This Works

Because all elements in `nums2` are guaranteed distinct, raw values themselves serve as collision-free hash keys without needing index mapping.

### 5. Important Edge Cases & Follow-Ups

- **Strictly decreasing `nums2` (`{5, 4, 3}`):** `nextGreater` remains empty and every query in `nums1` cleanly defaults to `-1`.
- **Follow-up — What if `nums2` allows duplicate values?** Map **indices** in `nums2` rather than values, and record a value-to-index lookup table.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(N + M)$ | $O(M)$ monotonic stack scan over `nums2` plus $O(N)$ hash lookups for `nums1`. |
| **Space** | $O(M)$ | Hash map and stack store at most $M = \text{nums2.size()}$ entries. |

> **Interview Pattern:** Offline Monotonic Stack + Hash Map (`nextGreater[st.top()] = val`). Precompute answers across the superset once, then answer subset queries in $O(1)$.
