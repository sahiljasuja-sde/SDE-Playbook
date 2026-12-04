---
title: Longest Consecutive Sequence
order: 5
subsection: "Arrays & Hashing"
difficulty: Medium
leetcode: https://leetcode.com/problems/longest-consecutive-sequence/
tags: [dsa, cpp, faang-160, arrays, hash-set]
---

# LeetCode 128 — Longest Consecutive Sequence

**LeetCode:** [Longest Consecutive Sequence](https://leetcode.com/problems/longest-consecutive-sequence/)

## Problem

Given an unsorted array of integers `nums`, return the length of the **longest consecutive elements sequence** in **$O(n)$ time**.

**Example:**
```text
Input:  nums = {100, 4, 200, 1, 3, 2}
Output: 4
Explanation: The longest consecutive sequence is {1, 2, 3, 4} of length 4.
```

---

## Optimal Approach: `unordered_set` Sequence-Start Filtering

### 1. Core Intuition

An integer `x` is the **beginning** of a maximal consecutive run **if and only if `x - 1` is absent** from the set:
1. Insert all unique elements of `nums` into `unordered_set<int> numSet`.
2. Iterate over `num` in `numSet` (iterating the deduplicated set also avoids redundant checks on duplicate values in `nums`):
   - If `numSet.count(num - 1) == 0`, `num` starts a sequence! Count upward `curr = num` while `numSet.count(curr + 1)` exists and update `bestLen`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <unordered_set>
#include <vector>
using namespace std;

class Solution {
public:
    int longestConsecutive(vector<int>& nums) {
        unordered_set<int> numSet(nums.begin(), nums.end());
        int bestLen = 0;

        for (int num : numSet) {
            if (!numSet.count(num - 1)) {
                int curr = num;
                int streak = 1;

                while (numSet.count(curr + 1)) {
                    ++curr;
                    ++streak;
                }

                bestLen = max(bestLen, streak);
            }
        }

        return bestLen;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {100, 4, 200, 1, 3, 2}`

- `numSet = {100, 4, 200, 1, 3, 2}`.
- `num = 100`: `99` absent $\rightarrow$ streak `1`.
- `num = 4, 3, 2`: `num - 1` present $\rightarrow$ skipped in $O(1)$.
- `num = 200`: `199` absent $\rightarrow$ streak `1`.
- `num = 1`: `0` absent $\rightarrow$ walks `2 -> 3 -> 4`, streak `4` $\rightarrow$ `bestLen = 4`.

**Final Output:** `4`

### 4. Why This Works

Even though there is a `while` loop inside the `for` loop, the `while` loop executes **only** at sequence starts (`!numSet.count(num - 1)`), so every element in `numSet` is touched **at most twice** across the entire run.

### 5. Important Edge Cases & Follow-Ups

- **Empty array (`{}`):** Returns `0`.
- **Heavy duplicates (`{1, 1, 1, 2, 2}`):** Iterating `numSet` rather than `nums` guarantees $O(n)$ even when `nums` has thousands of identical start elements.
- **Follow-up — Union-Find (DSU):** Union `x` with `x + 1` if present and track maximum component size.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ average | Each unique number is checked once in the outer loop and visited at most once in an inner `while` walk. |
| **Space** | $O(n)$ | `unordered_set` holds up to $n$ unique integers. |

> **Interview Pattern:** Sequence-Starter Filtering (`if (!set.count(x - 1))`). Filtering inner expansions to sequence heads turns nested-looking loops into amortized $O(n)$.
