---
title: Longest Consecutive Sequence
order: 29
subsection: Hash Maps and Sets
difficulty: Medium
leetcode: https://leetcode.com/problems/longest-consecutive-sequence/
tags: [dsa, cpp, hashing, hash-set, array]
---

# LeetCode 128 — Longest Consecutive Sequence

**LeetCode:** [Longest Consecutive Sequence](https://leetcode.com/problems/longest-consecutive-sequence/)

## Problem

Given an unsorted array of integers `nums`, return the **length of the longest consecutive elements sequence** (`x, x + 1, x + 2, ...`). You must write an algorithm that runs in **$O(n)$ time**.

**Example:**
```text
Input:  nums = {100, 4, 200, 1, 3, 2}
Output: 4
Explanation: The longest consecutive sequence is {1, 2, 3, 4}, which has length 4.
```

---

## Optimal Approach: Sequence-Start Filtered Hash Set Expansion

### 1. Core Intuition

Insert all elements into an `unordered_set<int> numSet` so membership queries take $O(1)$ average time.

To avoid $O(n^2)$ redundant scans across the same chain:
1. Iterate over the deduplicated elements `x` inside `numSet`.
2. Check if `x` is the **true start** of a consecutive run by verifying `!numSet.count(x - 1)`.
3. If `x - 1` exists, skip `x` (it will be counted when its sequence's true start is processed).
4. Otherwise, walk upward (`curr + 1, curr + 2, ...`) in `numSet` to measure the full streak length.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <unordered_set>
#include <vector>
using namespace std;

class Solution {
public:
    int longestConsecutive(vector<int>& nums) {
        if (nums.empty()) return 0;

        unordered_set<int> numSet(nums.begin(), nums.end());
        int maxLen = 0;

        for (int x : numSet) {
            // Only expand from the left boundary of a consecutive chain
            if (!numSet.count(x - 1)) {
                int curr = x;
                int len = 1;

                while (numSet.count(curr + 1)) {
                    ++curr;
                    ++len;
                }

                maxLen = max(maxLen, len);
            }
        }

        return maxLen;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {100, 4, 200, 1, 3, 2}`  
**`numSet`:** `{100, 4, 200, 1, 3, 2}`

- `x = 100`: `99` not in set $\rightarrow$ expand `100` (`len = 1`), `maxLen = 1`.
- `x = 4`: `3` is in set $\rightarrow$ skip.
- `x = 200`: `199` not in set $\rightarrow$ expand `200` (`len = 1`), `maxLen = 1`.
- `x = 1`: `0` not in set $\rightarrow$ expand `1 -> 2 -> 3 -> 4` (`len = 4`), `maxLen = 4`.
- `x = 3` and `x = 2`: `2` and `1` are in set $\rightarrow$ both skipped.

**Final Output:** `4`

### 4. Why This Works

Although a `while` loop sits inside a `for` loop, each element in `numSet` is visited **at most twice**—once in the outer loop and at most once during the upward expansion from its sequence's unique starting element—giving strictly $O(n)$ amortized time.

### 5. Important Edge Cases

- **Empty input (`{}`):** Returns `0` immediately.
- **Heavy duplicates (`{1, 1, 1, 2, 2}`):** Iterating over `numSet` instead of `nums` avoids re-checking duplicate sequence heads.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Each distinct element is probed at most twice across the entire execution. |
| **Space** | $O(n)$ | `unordered_set` holds up to `n` distinct integers. |

> **Interview Pattern:** Left-Boundary Sequence Filtering (`!set.count(x - 1)`). Whenever counting contiguous chains in an unsorted set, trigger expansion **only** at elements that have no predecessor.
