---
title: First Missing Positive
order: 46
subsection: In-Place Hashing and Index Placement
difficulty: Hard
leetcode: https://leetcode.com/problems/first-missing-positive/
tags: [dsa, cpp, hashing, cyclic-sort, in-place-hashing]
---

# LeetCode 41 — First Missing Positive

**LeetCode:** [First Missing Positive](https://leetcode.com/problems/first-missing-positive/)

## Problem

Given an unsorted integer array `nums`, return the **smallest missing positive integer** (`1, 2, 3, ...`). You must implement an algorithm that runs in **$O(n)$ time** and uses **$O(1)$ auxiliary space**.

**Example:**
```text
Input:  nums = {3, 4, -1, 1}
Output: 2
Explanation: Placing 1 at index 0, 3 at index 2, and 4 at index 3 leaves index 1 mismatched -> missing 2.
```

---

## Optimal Approach: In-Place Cyclic Sort (`nums[i] -> index nums[i] - 1`)

### 1. Core Intuition

For an array of length `n`, the first missing positive integer **must** lie in `[1, n + 1]` (by the Pigeonhole Principle, if all of `1..n` are present, the answer is `n + 1`).

Place every valid number `x = nums[i]` (`1 <= x <= n`) into its home index `x - 1`:
1. While `nums[i] >= 1 && nums[i] <= n && nums[nums[i] - 1] != nums[i]`, swap `nums[i]` with `nums[nums[i] - 1]`.
   *(Note: Checking `nums[nums[i] - 1] != nums[i]` prevents infinite loops on duplicate values!)*
2. Scan `i = 0 .. n - 1` and return the first `i + 1` where `nums[i] != i + 1`. If all match, return `n + 1`.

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
            while (nums[i] >= 1 && nums[i] <= n && nums[nums[i] - 1] != nums[i]) {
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

- `i = 0`: `nums[0] = 3` $\rightarrow$ swap with `nums[2]` (`{-1, 4, 3, 1}`); `-1` out of range, stop.
- `i = 1`: `nums[1] = 4` $\rightarrow$ swap with `nums[3]` (`{-1, 1, 3, 4}`); `nums[1] = 1` $\rightarrow$ swap with `nums[0]` (`{1, -1, 3, 4}`); `-1` out of range, stop.
- `i = 2, 3`: `nums[2] == 3`, `nums[3] == 4` (already home).
- **Scan:** `i = 0` (`1 == 1`), `i = 1` (`-1 != 2`) $\rightarrow$ return `2`.

### 4. Why This Works

Every `swap` places at least one element into its final home index `val - 1`, so at most `n` swaps occur across the entire outer loop—guaranteeing strict $O(n)$ runtime.

### 5. Important Edge Cases

- **Duplicate target values (`{1, 1}`):** `nums[nums[i] - 1] != nums[i]` sees `nums[0] == 1 == nums[1]` and terminates immediately instead of looping infinitely.
- **Complete permutation (`{1, 2, 3}`):** Loop finishes and returns `n + 1 = 4`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Amortized $O(n)$ swaps because each swap settles at least one number permanently. |
| **Space** | $O(1)$ | Rearranges elements in-place inside `nums`. |

> **Interview Pattern:** Cyclic Sort Placement (`swap(nums[i], nums[nums[i] - 1])`). Whenever finding missing/corrupted elements in `[1..n]` in $O(1)$ space without sign-bit safety (because negative numbers exist in the input!), use Cyclic Sort.
