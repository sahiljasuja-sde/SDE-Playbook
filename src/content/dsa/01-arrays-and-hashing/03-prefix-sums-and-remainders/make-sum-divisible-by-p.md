---
title: Make Sum Divisible by P
order: 19
subsection: Prefix Sums and Remainders
difficulty: Medium
leetcode: https://leetcode.com/problems/make-sum-divisible-by-p/
tags: [dsa, cpp, hashing, prefix-sum, modular-arithmetic]
---

# LeetCode 1590 — Make Sum Divisible by P

**LeetCode:** [Make Sum Divisible by P](https://leetcode.com/problems/make-sum-divisible-by-p/)

## Problem

Given an array of positive integers `nums`, remove the **smallest** subarray (possibly empty, **not allowed to remove the whole array**) such that the sum of the remaining elements is divisible by `p`. Return the length of the smallest subarray to remove, or `-1` if impossible.

**Example:**
```text
Input:  nums = {3, 1, 4, 2}, p = 6
Output: 1
Explanation: Total sum is 10 (10 % 6 = 4). Removing subarray {4} leaves {3, 1, 2} with sum 6, divisible by 6.
```

---

## Optimal Approach: Prefix Remainder Latest-Index Hash Map

### 1. Core Intuition

Let `target = (sum of all elements) % p`:
- If `target == 0`, the array sum is already divisible by `p`—return `0`.
- Otherwise, removing a subarray `[j + 1 .. i]` leaves a sum divisible by `p` **if and only if** the removed subarray's sum satisfies:
  $$(P[i] - P[j]) \equiv \text{target} \pmod p \iff P[j] \bmod p = (P[i] \bmod p - \text{target} + p) \bmod p$$

To **minimize** the removed subarray length `i - j`, store the **most recent (latest) index** where each prefix remainder occurred in `lastRemIdx`:
- Seed `lastRemIdx[0] = -1`.
- At each index `i`, compute `needed = (currMod - target + p) % p`. If `needed` exists in `lastRemIdx`, update `minLen = min(minLen, i - lastRemIdx[needed])`.
- Always update `lastRemIdx[currMod] = i` (overwriting earlier indices so future matches are as short as possible!).

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

class Solution {
public:
    int minSubarray(vector<int>& nums, int p) {
        long long totalSum = 0;
        for (int x : nums) totalSum += x;

        int target = static_cast<int>(totalSum % p);
        if (target == 0) return 0;

        int n = static_cast<int>(nums.size());
        unordered_map<int, int> lastRemIdx;
        lastRemIdx.reserve(n + 1);
        lastRemIdx[0] = -1;

        int currMod = 0;
        int minLen = n;

        for (int i = 0; i < n; ++i) {
            currMod = (currMod + nums[i]) % p;
            int needed = (currMod - target + p) % p;

            auto it = lastRemIdx.find(needed);
            if (it != lastRemIdx.end()) {
                minLen = min(minLen, i - it->second);
            }

            // Overwrite with latest index to minimize future removed subarray length
            lastRemIdx[currMod] = i;
        }

        return minLen == n ? -1 : minLen;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {3, 1, 4, 2}`, `p = 6`  
**Total Sum:** `10`, `target = 10 % 6 = 4`  
**Initially:** `lastRemIdx = {0: -1}`, `currMod = 0`, `minLen = 4`

- **`i = 0` (`3`):** `currMod = 3`, `needed = (3 - 4 + 6) % 6 = 5` (miss) $\rightarrow$ `lastRemIdx[3] = 0`.
- **`i = 1` (`1`):** `currMod = 4`, `needed = (4 - 4 + 6) % 6 = 0` (hit at `-1`) $\rightarrow$ `minLen = min(4, 1 - (-1)) = 2`, `lastRemIdx[4] = 1`.
- **`i = 2` (`4`):** `currMod = 2`, `needed = (2 - 4 + 6) % 6 = 4` (hit at `1`) $\rightarrow$ `minLen = min(2, 2 - 1) = 1`, `lastRemIdx[2] = 2`.
- **`i = 3` (`2`):** `currMod = 4`, `needed = 0` (hit at `-1`) $\rightarrow$ `minLen = min(1, 3 - (-1)) = 1`, `lastRemIdx[4] = 3`.

**Final Output:** `1`

### 4. Why This Works

Any valid removal `[j + 1 .. i]` eliminates the surplus remainder `target` from `totalSum`. Updating `lastRemIdx[currMod] = i` at every step guarantees we always pair `i` with the closest preceding prefix having remainder `needed`.

### 5. Important Edge Cases

- **Only removing the entire array works:** `nums = {1, 2, 3}, p = 7` $\rightarrow$ `minLen` equals `n` (`3`), so `minLen == n ? -1 : minLen` properly rejects removing the whole array and returns `-1`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Two linear passes over `nums` with $O(1)$ average hash map lookups. |
| **Space** | $O(\min(n, p))$ | Stores at most `p` distinct remainders in `lastRemIdx`. |

> **Interview Pattern:** Modular Complement Removal (`needed = (currMod - target + p) % p`). Contrast with LC 523: to **maximize** subarray length, store the **earliest** index; to **minimize** subarray length, overwrite with the **latest** index.
