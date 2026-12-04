---
title: Next Greater Element II
order: 40
subsection: "Stack, Queue & Monotonic"
difficulty: Medium
leetcode: https://leetcode.com/problems/next-greater-element-ii/
tags: [dsa, cpp, faang-160, monotonic-stack, arrays]
---

# LeetCode 503 — Next Greater Element II

**LeetCode:** [Next Greater Element II](https://leetcode.com/problems/next-greater-element-ii/)

## Problem

Given a **circular** integer array `nums` (the next element of `nums[n - 1]` is `nums[0]`), return the **next greater number** for every element in `nums`. If it doesn't exist, output `-1` for this number.

**Example:**
```text
Input:  nums = {1, 2, 1}
Output: {2, -1, 2}
Explanation: Wrapping circularly from index 2 reaches nums[0] = 1 and then nums[1] = 2.
```

---

## Optimal Approach: Virtual $2N$ Circular Unrolling + Monotonic Decreasing Stack

### 1. Core Intuition

Wrapping around a circular array of length $n$ once is equivalent to scanning a duplicated array of length $2n$ via modulo indexing `idx = i % n`:
1. Initialize `vector<int> res(n, -1)` and a monotonic decreasing stack `st` of indices.
2. Loop `i` from `0` to `2 * n - 1`:
   - Let `int idx = i % n`.
   - While `!st.empty() && nums[idx] > nums[st.top()]`, set `res[st.top()] = nums[idx]` and `st.pop()`.
   - Only push `st.push(idx)` during the **first pass (`i < n`)**—elements in the second pass exist solely to resolve unresolved entries from the first pass.

### 2. Optimal C++ Solution

```cpp
#include <stack>
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> nextGreaterElements(vector<int>& nums) {
        int n = static_cast<int>(nums.size());
        vector<int> res(n, -1);
        stack<int> st;

        for (int i = 0; i < 2 * n; ++i) {
            int idx = i % n;
            while (!st.empty() && nums[idx] > nums[st.top()]) {
                res[st.top()] = nums[idx];
                st.pop();
            }
            if (i < n) {
                st.push(idx);
            }
        }

        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 2, 1}` (`n = 3`)

- `i = 0 (idx = 0, val = 1)`: `st = [0]`
- `i = 1 (idx = 1, val = 2 > 1)`: pops `0` (`res[0] = 2`), `st = [1]`
- `i = 2 (idx = 2, val = 1)`: `st = [1, 2]`
- `i = 3 (idx = 0, val = 1)`: no pop (`i >= n`, nothing pushed)
- `i = 4 (idx = 1, val = 2 > 1)`: pops `2` (`res[2] = 2`), `st = [1]`
- `i = 5 (idx = 2, val = 1)`: loop ends; index `1` stays `-1`.

**Final Output:** `{2, -1, 2}`

### 4. Why This Works

Any element with a greater circular successor encounters it within at most $n - 1$ steps forward, so iterating up to `2 * n - 1` guarantees full circular coverage without physically doubling the input vector.

### 5. Important Edge Cases & Follow-Ups

- **All identical elements (`{5, 5, 5}`):** Strict `>` never triggers; returns `{-1, -1, -1}`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Runs $2n$ iterations; at most $n$ indices are pushed and popped. |
| **Space** | $O(n)$ | Stack holds at most $n$ indices (`if (i < n)`). |

> **Interview Pattern:** Circular Virtual Doubling (`for (int i = 0; i < 2 * n; ++i)` with `idx = i % n` and `if (i < n) st.push(idx)`).
