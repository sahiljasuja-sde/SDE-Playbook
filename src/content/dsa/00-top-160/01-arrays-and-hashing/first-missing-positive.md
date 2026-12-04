---
title: First Missing Positive
order: 6
subsection: "Arrays & Hashing"
difficulty: Hard
leetcode: https://leetcode.com/problems/first-missing-positive/
tags: [dsa, cpp, faang-160, arrays, cyclic-sort]
---

# LeetCode 41 — First Missing Positive

**LeetCode:** [First Missing Positive](https://leetcode.com/problems/first-missing-positive/)

## Problem

Given an unsorted integer array `nums`, return the **smallest missing positive integer** (`>= 1`) in **$O(n)$ time** and **$O(1)$ auxiliary space**.

**Example:**
```text
Input:  nums = {3, 4, -1, 1}
Output: 2
Explanation: Placing 1 at index 0, 3 at index 2, and 4 at index 3 yields {1, -1, 3, 4}; index 1 holds -1 != 2.
```

---

## Optimal Approach: In-Place Cyclic Sort (Index-as-Hash-Bucket)

### 1. Core Intuition

By the Pigeonhole Principle, an array of length $n$ can contain at most all integers `1..n`, so the first missing positive **must lie in `[1, n + 1]`**. Use the input array itself as a 1-indexed hash table where value `v` belongs at index `v - 1`:
1. For each index `i` from `0` to `n - 1`:
   - While `1 <= nums[i] <= n` **and** `nums[nums[i] - 1] != nums[i]`, swap `nums[i]` with `nums[nums[i] - 1]`.
2. Scan `i` from `0` to `n - 1`: the first index where `nums[i] != i + 1` reveals missing positive `i + 1`.
3. If every position `0..n - 1` holds `i + 1`, return `n + 1`.

### 2. Optimal C++ Solution

```cpp
#include <utility>
#include <vector>
using namespace std;

class Solution {
public:
    int firstMissingPositive(vector<int>& nums) {
        int n = static_cast<int>(nums.size());

        for (int i = 0; i < n; ++i) {
            while (nums[i] >= 1 && nums[i] <= n &&
                   nums[nums[i] - 1] != nums[i]) {
                swap(nums[i], nums[nums[i] - 1]);
            }
        }

        for (int i = 0; i < n; ++i) {
            if (nums[i] != i + 1) {
                return i + 1;
            }
        }

        return n + 1;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {3, 4, -1, 1}` (`n = 4`)

- `i = 0`: `nums[0] = 3` swaps with `nums[2] = -1` $\rightarrow$ `{-1, 4, 3, 1}` (`-1 < 1`, loop stops).
- `i = 1`: `nums[1] = 4` swaps with `nums[3] = 1` $\rightarrow$ `{-1, 1, 3, 4}`; then `nums[1] = 1` swaps with `nums[0] = -1` $\rightarrow$ `{1, -1, 3, 4}`.
- `i = 2, 3`: `3` and `4` already sit at indices `2` and `3`.
- Second pass: at `i = 1`, `nums[1] = -1 != 2` $\rightarrow$ returns `2`.

**Final Output:** `2`

### 4. Why This Works

Every `swap(nums[i], nums[nums[i] - 1])` places at least one element into its permanent home index `v - 1`, bounding total swaps across the entire nested loop to at most $n$.

### 5. Important Edge Cases & Follow-Ups

- **Duplicate target values (`{1, 1}`):** Checking `nums[nums[i] - 1] != nums[i]` prevents an infinite swap loop when `1` is already at index `0`.
- **Complete permutation (`{1, 2, 3}`):** Returns `n + 1 = 4`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Each swap permanently settles at least one element into `nums[v - 1]`, capping total swaps at $n$. |
| **Space** | $O(1)$ auxiliary | Reorders elements in-place inside `nums`. |

> **Interview Pattern:** Cyclic Sort Home-Index Placement (`swap(nums[i], nums[nums[i] - 1])`). Canonical $O(n)$ time / $O(1)$ space trick when values lie in `1..n`.
