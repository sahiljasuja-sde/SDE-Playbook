---
title: Make Array Strictly Increasing
order: 1054
difficulty: Hard
leetcode: https://leetcode.com/problems/make-array-strictly-increasing/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, lis, binary-search, hash-map]
subsection: "Dynamic Programming - Longest Increasing Subsequence"
---

# LeetCode 1187 — Make Array Strictly Increasing

**LeetCode:** [Make Array Strictly Increasing](https://leetcode.com/problems/make-array-strictly-increasing/)

## Problem

Given two integer arrays `arr1` and `arr2`, return the **minimum** number of operations (possibly zero) needed to make `arr1` **strictly increasing**. In one operation, you can choose two indices `0 <= i < arr1.length` and `0 <= j < arr2.length` and do the assignment `arr1[i] = arr2[j]`. If there is no way to make `arr1` strictly increasing, return `-1`.

**Example:**
```text
Input:  arr1 = {1, 5, 3, 6, 7}, arr2 = {1, 3, 2, 4}
Output: 1
Explanation: Replace 5 with 2 -> {1, 2, 3, 6, 7} (1 operation).
```

---

## Optimal Approach: Sorted-Pool Binary Search + Frontier Value-to-Ops DP ($O(N \cdot M \log M)$)

### 1. Core Intuition

Sort and deduplicate `arr2` so binary search (`upper_bound`) finds the **smallest replacement value strictly greater than `prevVal`** in $O(\log M)$ time. Maintain a hash map `dp[lastVal] = minOps` representing the minimum replacements needed to make prefix `arr1[0 .. i - 1]` strictly increasing and end with value `lastVal` (seeded with `dp[-1] = 0` since all inputs are `>= 0`):

For each element `x = arr1[i]`, build `nextDp` by transitioning from every `[prevVal, ops]` in `dp`:
1. **Keep `x` unchanged (`x > prevVal`):** `nextDp[x] = min(nextDp[x], ops)`.
2. **Replace `x` with smallest `y > prevVal` in `arr2`:** Locate `it = upper_bound(arr2.begin(), arr2.end(), prevVal)`. Picking the *smallest* valid `y` always dominates larger choices because it leaves maximum room for future elements: `nextDp[*it] = min(nextDp[*it], ops + 1)`.

If `nextDp` ever becomes empty, return `-1`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <climits>
#include <unordered_map>
#include <vector>
using namespace std;

class Solution {
public:
    int makeArrayIncreasing(vector<int>& arr1, vector<int>& arr2) {
        sort(arr2.begin(), arr2.end());
        arr2.erase(unique(arr2.begin(), arr2.end()), arr2.end());

        // dp[lastVal] = minimum operations to reach prefix ending with lastVal
        unordered_map<int, int> dp;
        dp[-1] = 0;

        auto relax = [](unordered_map<int, int>& table, int key, int val) {
            auto it = table.find(key);
            if (it == table.end()) {
                table.emplace(key, val);
            } else {
                it->second = min(it->second, val);
            }
        };

        for (int x : arr1) {
            unordered_map<int, int> nextDp;
            for (const auto& [prevVal, ops] : dp) {
                // Option 1: Keep arr1[i] as-is if strictly greater than prevVal
                if (x > prevVal) {
                    relax(nextDp, x, ops);
                }

                // Option 2: Replace arr1[i] with smallest value in arr2 strictly > prevVal
                auto it = upper_bound(arr2.begin(), arr2.end(), prevVal);
                if (it != arr2.end()) {
                    relax(nextDp, *it, ops + 1);
                }
            }

            if (nextDp.empty()) {
                return -1;
            }
            dp = move(nextDp);
        }

        int minOps = INT_MAX;
        for (const auto& [lastVal, ops] : dp) {
            minOps = min(minOps, ops);
        }

        return minOps;
    }
};
```

### 3. Detailed Dry Run

**Input:** `arr1 = {1, 5, 3, 6, 7}`, `arr2 = {4, 3, 1}`

- Deduplicated `arr2 = {1, 3, 4}`.
- Init: `dp = {-1: 0}`.
- `x = 1`: keep `1 > -1` (`ops = 0`); replace with `1 > -1` (`ops = 1`) $\rightarrow$ `dp = {1: 0}`.
- `x = 5`: keep `5 > 1` (`ops = 0`); replace with `upper_bound(1) = 3` (`ops = 1`) $\rightarrow$ `dp = {5: 0, 3: 1}`.
- `x = 3`:
  - From `5: 0`: `3 > 5` false; `upper_bound(5)` = end.
  - From `3: 1`: `3 > 3` false; `upper_bound(3) = 4` (`ops = 2`) $\rightarrow$ `dp = {4: 2}`.
- `x = 6`: keep `6 > 4` (`ops = 2`); `upper_bound(4)` = end $\rightarrow$ `dp = {6: 2}`.
- `x = 7`: keep `7 > 6` (`ops = 2`) $\rightarrow$ `dp = {7: 2}`.
- Minimum `ops` = `2`.

**Final Output:** `2`

### 4. Why This Works

At every prefix `i`, only values drawn from `{arr1[i]} U arr2` can appear as `lastVal`, bounding the frontier map size by `min(i + 1, M + 1)` while greedily choosing `upper_bound(prevVal)` prunes all suboptimal replacements.

### 5. Important Edge Cases & Follow-Ups

- **Impossible sequence (`arr1 = {1, 5, 3, 6, 7}`, `arr2 = {1, 6, 3, 3}`):** `nextDp` becomes empty at `x = 6` and returns `-1` immediately.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(N \cdot M \log M)$ | At most $O(M)$ frontier states per step `i` ($1 \le i \le N$), each executing one $O(\log M)$ `upper_bound`. |
| **Space** | $O(M)$ | Frontier hash maps `dp` and `nextDp` store at most $M + 1$ entries. |

> **Interview Pattern:** Value-Keyed Frontier DP + Greedy `upper_bound` Replacement (`dp[lastVal] = minOps`).
