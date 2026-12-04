---
title: 4Sum II
order: 5
subsection: Hash Maps and Sets
difficulty: Medium
leetcode: https://leetcode.com/problems/4sum-ii/
tags: [dsa, cpp, hashing, hash-map, meet-in-the-middle]
---

# LeetCode 454 — 4Sum II

**LeetCode:** [4Sum II](https://leetcode.com/problems/4sum-ii/)

## Problem

Given four integer arrays `nums1`, `nums2`, `nums3`, and `nums4`, all of length `n`, return the number of index tuples `(i, j, k, l)` (`0 <= i, j, k, l < n`) such that:
$$nums1[i] + nums2[j] + nums3[k] + nums4[l] == 0$$

**Example:**
```text
Input:  nums1 = {1, 2}, nums2 = {-2, -1}, nums3 = {-1, 2}, nums4 = {0, 2}
Output: 2
Explanation:
1. (0, 0, 0, 1) -> 1 + (-2) + (-1) + 2 = 0
2. (1, 1, 0, 0) -> 2 + (-1) + (-1) + 0 = 0
```

---

## Optimal Approach: Meet-in-the-Middle Pair Sum Hash Map

### 1. Core Intuition

Brute-forcing all 4-tuples takes $O(n^4)$ time. Rewrite the equation by splitting the four arrays into two halves:
$$nums1[i] + nums2[j] = -(nums3[k] + nums4[l])$$

1. **First Half ($O(n^2)$):** Compute all $n^2$ pair sums `a + b` for `a in nums1, b in nums2` and store their frequencies in `unordered_map<int, int> pairCount`.
2. **Second Half ($O(n^2)$):** For every pair `(c, d)` in `nums3 x nums4`, look up `-(c + d)` in `pairCount` and add its frequency to `ans`.

### 2. Optimal C++ Solution

```cpp
#include <unordered_map>
#include <vector>
using namespace std;

class Solution {
public:
    int fourSumCount(vector<int>& nums1, vector<int>& nums2,
                     vector<int>& nums3, vector<int>& nums4) {
        int n = static_cast<int>(nums1.size());
        unordered_map<int, int> pairCount;
        pairCount.reserve(n * n);

        // Precompute all pairwise sums from nums1 and nums2
        for (int a : nums1) {
            for (int b : nums2) {
                ++pairCount[a + b];
            }
        }

        int tuples = 0;

        // Match complements from nums3 and nums4
        for (int c : nums3) {
            for (int d : nums4) {
                auto it = pairCount.find(-(c + d));
                if (it != pairCount.end()) {
                    tuples += it->second;
                }
            }
        }

        return tuples;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums1 = {1, 2}`, `nums2 = {-2, -1}`, `nums3 = {-1, 2}`, `nums4 = {0, 2}`

1. **Build `pairCount` (`nums1 + nums2`):**
   - `1 + (-2) = -1`
   - `1 + (-1) = 0`
   - `2 + (-2) = 0`
   - `2 + (-1) = 1`
   - `pairCount = {-1: 1, 0: 2, 1: 1}`.
2. **Query `-(nums3 + nums4)`:**
   - `(-1) + 0 = -1` $\rightarrow$ lookup `1` $\rightarrow$ `tuples += 1` (`1`).
   - `(-1) + 2 = 1` $\rightarrow$ lookup `-1` $\rightarrow$ `tuples += 1` (`2`).
   - `2 + 0 = 2` $\rightarrow$ lookup `-2` (miss).
   - `2 + 2 = 4` $\rightarrow$ lookup `-4` (miss).

**Final Output:** `2`

### 4. Why This Works

Because each tuple picks one index from each independent array, duplicate values across distinct index pairs `(i, j)` represent distinct tuples—so summing `pairCount[-(c + d)]` counts every valid 4-tuple exactly once.

### 5. Important Edge Cases

- **All zeroes:** `n = 200` with all `0`s $\rightarrow$ `pairCount[0] = 40000`, total tuples $= 200^4 = 1.6 \times 10^9$ (fits in signed 32-bit `int`).
- **Pre-reserving bucket capacity:** `pairCount.reserve(n * n)` avoids repeated rehashing when `n = 200` (`40,000` entries).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n^2)$ | Reduces $O(n^4)$ search to two $O(n^2)$ loops via Meet-in-the-Middle hashing. |
| **Space** | $O(n^2)$ | Hash map holds at most $n^2$ distinct pair sums. |

> **Interview Pattern:** Meet-in-the-Middle Hashing (`A + B = -(C + D)`). Whenever combining 4 independent sets to hit a target, group into two pairs of size $N^2$ and join via a frequency hash map.
