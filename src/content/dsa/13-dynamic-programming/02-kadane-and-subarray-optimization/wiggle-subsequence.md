---
title: Wiggle Subsequence
order: 1012
difficulty: Medium
leetcode: https://leetcode.com/problems/wiggle-subsequence/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, greedy, arrays]
subsection: "Dynamic Programming - Kadane and Subarray Optimization"
---

# LeetCode 376 — Wiggle Subsequence

**LeetCode:** [Wiggle Subsequence](https://leetcode.com/problems/wiggle-subsequence/)

## Problem

A **wiggle sequence** is a sequence where the differences between successive numbers strictly alternate between positive and negative. A sequence with one element and a sequence with two non-equal elements are trivially wiggle sequences. Given an integer array `nums`, return *the length of the longest **wiggle subsequence** of `nums`*.

**Example:**
```text
Input:  nums = {1, 7, 4, 9, 2, 5}
Output: 6
Explanation: Differences {+6, -3, +5, -7, +3} strictly alternate in sign across all 6 elements.
```

---

## Optimal Approach: Up/Down Alternating Peak-Valley DP ($O(1)$ Space)

### 1. Core Intuition

Maintain two running subsequence lengths up to index `i`:
- `up`: length of the longest wiggle subsequence ending with an **upward** transition (`prev < curr`).
- `down`: length of the longest wiggle subsequence ending with a **downward** transition (`prev > curr`).

At each adjacent step `nums[i - 1] -> nums[i]`:
- **Rising (`nums[i] > nums[i - 1]`):** Extend the best downward-ending sequence: `up = down + 1` (`down` stays unchanged).
- **Falling (`nums[i] < nums[i - 1]`):** Extend the best upward-ending sequence: `down = up + 1` (`up` stays unchanged).
- **Plateau (`nums[i] == nums[i - 1]`):** No strict sign change—both `up` and `down` remain unchanged.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int wiggleMaxLength(vector<int>& nums) {
        int up = 1;
        int down = 1;

        for (size_t i = 1; i < nums.size(); ++i) {
            if (nums[i] > nums[i - 1]) {
                up = down + 1;
            } else if (nums[i] < nums[i - 1]) {
                down = up + 1;
            }
        }

        return max(up, down);
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 17, 5, 10, 13, 15, 10, 5, 16, 8}`

- Init: `up = 1, down = 1`.
- `1 -> 17` (`>`): `up = 2, down = 1`.
- `17 -> 5` (`<`): `down = 3, up = 2`.
- `5 -> 10` (`>`): `up = 4, down = 3`.
- `10 -> 13` (`>`): `up = 4, down = 3` (absorbs monotonic climb).
- `13 -> 15` (`>`): `up = 4, down = 3`.
- `15 -> 10` (`<`): `down = 5, up = 4`.
- `10 -> 5` (`<`): `down = 5, up = 4` (absorbs monotonic drop).
- `5 -> 16` (`>`): `up = 6, down = 5`.
- `16 -> 8` (`<`): `down = 7, up = 6`.
- Returns `max(6, 7) = 7`.

**Final Output:** `7`

### 4. Why This Works

Along any monotonic run (`5 -> 10 -> 13 -> 15`), `up = down + 1` stays constant while implicitly replacing the peak with the newest extreme (`15`), which only *increases* the chance that the next element drops below it.

### 5. Important Edge Cases & Follow-Ups

- **All equal elements (`nums = {3, 3, 3}`):** Neither branch executes, returning `max(1, 1) = 1`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass over `nums`. |
| **Space** | $O(1)$ | Uses only two integer counters (`up`, `down`). |

> **Interview Pattern:** Alternating Slope-State DP (`if (inc) up = down + 1; else if (dec) down = up + 1;`). Compresses $O(n^2)$ subsequence DP into $O(n)$ time and $O(1)$ space.
