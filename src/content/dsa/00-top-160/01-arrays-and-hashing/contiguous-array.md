---
title: Contiguous Array
order: 10
subsection: "Arrays & Hashing"
difficulty: Medium
leetcode: https://leetcode.com/problems/contiguous-array/
tags: [dsa, cpp, faang-160, arrays, prefix-sum, hash-map]
---

# LeetCode 525 — Contiguous Array

**LeetCode:** [Contiguous Array](https://leetcode.com/problems/contiguous-array/)

## Problem

Given a binary array `nums` containing only `0`s and `1`s, return the **maximum length** of a contiguous subarray with an **equal number of `0` and `1`**.

**Example:**
```text
Input:  nums = {0, 1, 0}
Output: 2
Explanation: Both {0, 1} and {1, 0} have equal counts of 0 and 1 (length 2).
```

---

## Optimal Approach: Domain Mapping (`0 -> -1`) + First-Seen Prefix Balance Hash Map

### 1. Core Intuition

Treat every `0` as `-1` and every `1` as `+1`. A contiguous subarray `nums[i..j]` has equal `0`s and `1`s **if and only if its transformed sum is `0`**, meaning `balance[j] == balance[i - 1]`:
1. Seed `firstSeen[0] = -1` (balance `0` before index `0`).
2. Iterate `i` from `0` to `n - 1`:
   - Update `balance += (nums[i] == 1 ? 1 : -1)`.
   - If `balance` already exists in `firstSeen`, update `maxLen = max(maxLen, i - firstSeen[balance])` (do **not** overwrite `firstSeen[balance]`, because keeping the earliest index maximizes subarray length!).
   - Otherwise record `firstSeen[balance] = i`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

class Solution {
public:
    int findMaxLength(vector<int>& nums) {
        unordered_map<int, int> firstSeen;
        firstSeen.reserve(nums.size() + 1);
        firstSeen[0] = -1;

        int balance = 0;
        int maxLen = 0;

        for (int i = 0; i < static_cast<int>(nums.size()); ++i) {
            balance += (nums[i] == 1) ? 1 : -1;

            if (auto it = firstSeen.find(balance); it != firstSeen.end()) {
                maxLen = max(maxLen, i - it->second);
            } else {
                firstSeen[balance] = i;
            }
        }

        return maxLen;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {0, 1, 0}`

- Init: `firstSeen = {0: -1}`, `balance = 0`, `maxLen = 0`.
- `i = 0` (`0`): `balance = -1` (unseen) $\rightarrow$ `firstSeen[-1] = 0`.
- `i = 1` (`1`): `balance = 0` (seen at `-1`) $\rightarrow$ `maxLen = max(0, 1 - (-1)) = 2`.
- `i = 2` (`0`): `balance = -1` (seen at `0`) $\rightarrow$ `maxLen = max(2, 2 - 0) = 2`.

**Final Output:** `2`

### 4. Why This Works

Mapping `0 -> -1` turns a two-variable counting constraint (`count0 == count1`) into a single prefix-sum collision check (`prefix[j] == prefix[i]`).

### 5. Important Edge Cases & Follow-Ups

- **All `0`s or all `1`s (`{1, 1, 1}`):** `balance` is strictly monotonic (`1, 2, 3`), so no collisions occur and `0` is returned.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ average | Single linear scan with $O(1)$ average hash map operations. |
| **Space** | $O(n)$ | `firstSeen` stores at most $n + 1$ balance states (can also use a `vector<int>(2 * n + 1, -2)` flat array for zero hash overhead). |

> **Interview Pattern:** Zero-to-Minus-One Reduction + First-Occurrence Map (`maxLen = max(maxLen, i - firstSeen[bal])`). Always preserve the earliest index when maximizing subarray length.
